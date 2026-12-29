import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Prisma, type PrismaClient } from '@prisma/client'
import { createDatabase, parseMoney } from '../src/infrastructure/database'
import { InventoryPersistence } from '../src/infrastructure/inventory-persistence'

it.each(['0', '10', '10.2', '10.25'])('conserva el importe %s', value => {
  expect(parseMoney(value).eq(value)).toBe(true)
})

it.each(['10.125', '10.250', '10.25\n', '1e2', 'NaN', 'Infinity'])('rechaza el importe %j', value => {
  expect(() => parseMoney(value)).toThrow('dos decimales')
})

const testUrl = process.env.SELINE_TEST_DATABASE_URL

describe.skipIf(!testUrl)('Persistencia PostgreSQL', () => {
  let db: PrismaClient
  let other: PrismaClient
  let inventory: InventoryPersistence

  beforeAll(() => {
    const url = new URL(testUrl!)
    if (url.hostname !== '127.0.0.1' || !url.pathname.endsWith('_phase3')) {
      throw new Error('Usa una base desechable de loopback cuyo nombre termine en _phase3.')
    }
    db = createDatabase(testUrl)
    other = createDatabase(testUrl)
    inventory = new InventoryPersistence(db)
  })

  afterAll(async () => {
    await Promise.all([db?.$disconnect(), other?.$disconnect()])
  })

  async function fixture() {
    const id = randomUUID()
    const first = id + '-a'
    const second = id + '-b'
    await db.branch.createMany({ data: [{ id: first, name: 'Origen' }, { id: second, name: 'Destino' }] })
    await db.role.create({ data: { id, name: id } })
    await db.operator.create({ data: { id, roleId: id } })
    await db.category.create({ data: { id, name: 'Ropa' } })
    await db.product.create({
      data: { id, code: id, name: 'Prenda', categoryId: id, salePrice: '10.25' },
    })
    await db.variant.create({ data: { id, productId: id, color: 'Rojo', size: 'S' } })
    const origin = await db.stock.create({ data: { variantId: id, branchId: first } })
    const target = await db.stock.create({ data: { variantId: id, branchId: second } })
    function input(quantity: number, reasonId: string, stockId = origin.id) {
      return { stockId, operatorId: id, reasonId, quantity }
    }
    return { id, origin, target, input }
  }

  it('protege dinero, variantes, saldo e inmutabilidad en PostgreSQL', async () => {
    const { id, input, origin } = await fixture()
    await expect(db.variant.create({
      data: { id: id + '-duplicate', productId: id, color: 'Rojo', size: 'S' },
    })).rejects.toMatchObject({ code: 'P2002' })
    await expect(db.$executeRaw`UPDATE "Product" SET "salePrice" = 10.250 WHERE id = ${id}`)
      .rejects.toThrow('product_sale_price_money')
    await expect(db.$executeRaw`UPDATE "Stock" SET quantity = -1 WHERE id = ${origin.id}`)
      .rejects.toThrow('stock_nonnegative')
    await expect(inventory.entry({ ...input(1, 'purchase'), unitCost: '10.125' })).rejects.toThrow('dos decimales')
    const movement = await inventory.entry({ ...input(1, 'purchase'), unitCost: '10.25' })
    const layer = await db.layer.findFirstOrThrow({ where: { movementId: movement.id } })
    expect(layer.unitCost.toFixed(2)).toBe('10.25')
    await expect(db.$executeRaw`
      INSERT INTO "Layer" ("stockId", "movementId", "receivedAt", "originSequence", "unitCost", quantity, remaining)
      VALUES (${origin.id}, ${movement.id}, now(), ${movement.id}, 10.125, 1, 1)
    `).rejects.toThrow('layer_cost_money')
    await expect(db.movement.update({ where: { id: movement.id }, data: { notes: 'editado' } }))
      .rejects.toThrow('historial es inmutable')
  })

  it('serializa salidas concurrentes y conserva saldo y asignaciones', async () => {
    const { origin, input } = await fixture()
    await inventory.entry({ ...input(5, 'purchase'), unitCost: '8.25' })
    const sale = { ...input(4, 'sale'), kind: 'SALE' as const, salePrice: '12.50' }
    await expect(inventory.issue({ ...sale, salePrice: '0.00' })).rejects.toThrow('positivo')
    const results = await Promise.allSettled([
      inventory.issue(sale), new InventoryPersistence(other).issue(sale),
    ])
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1)
    const rejected = results.find(result => result.status === 'rejected')
    expect(rejected?.reason.message).toContain('Stock insuficiente')
    const stock = await db.stock.findUniqueOrThrow({
      where: { id: origin.id }, include: { movements: { include: { allocations: true } }, layers: true },
    })
    expect(stock.quantity).toBe(1)
    expect(stock.layers[0].remaining).toBe(1)
    expect(stock.movements).toHaveLength(2)
    expect(stock.movements.find(movement => movement.kind === 'SALE')?.allocations[0].quantity).toBe(4)
  })

  it('recibe 7 de 10 y conserva el desempate FIFO y el origen de cada tramo', async () => {
    const { origin, target, input } = await fixture()
    const entries = await db.$transaction(async tx => {
      const at = new Date('2025-01-01T12:00:00Z')
      const first = await tx.movement.create({
        data: { ...input(5, 'purchase'), kind: 'ENTRY', before: 0, after: 5, occurredAt: at },
      })
      const second = await tx.movement.create({
        data: { ...input(5, 'purchase'), kind: 'ENTRY', before: 5, after: 10, occurredAt: at },
      })
      // Inserción inversa para demostrar que el desempate usa la secuencia de ingreso.
      for (const [movement, unitCost] of [[second, '11.25'], [first, '10.25']] as const) {
        await tx.layer.create({
          data: {
            stockId: origin.id, receivedAt: at, originSequence: movement.id,
            movementId: movement.id, quantity: 5, remaining: 5, unitCost,
          },
        })
      }
      await tx.stock.update({ where: { id: origin.id }, data: { quantity: 10 } })
      return { at, first, second }
    })
    const shipment = await inventory.sendTransfer(input(10, 'transfer-out'))
    const receipt = await inventory.receiveTransfer(input(7, 'transfer-in', target.id), shipment.id)
    expect(receipt.originalId).toBe(shipment.id)
    expect(await inventory.transferPending(shipment.id)).toBe(3)
    const layers = await db.layer.findMany({ where: { movementId: receipt.id }, orderBy: { originSequence: 'asc' } })
    expect(layers.map(layer => [layer.quantity, layer.unitCost.toFixed(2), layer.receivedAt, layer.originSequence]))
      .toEqual([[5, '10.25', entries.at, entries.first.id], [2, '11.25', entries.at, entries.second.id]])
    await expect(inventory.receiveTransfer(input(4, 'transfer-in', target.id), shipment.id)).rejects.toThrow('saldo')
    expect((await db.stock.findUniqueOrThrow({ where: { id: target.id } })).quantity).toBe(7)
    await inventory.receiveTransfer(input(3, 'transfer-in', target.id), shipment.id)
    expect(await inventory.transferPending(shipment.id)).toBe(0)
  })

  it('revierte un intercambio incompleto y conserva vínculos si se completa', async () => {
    const { origin, target, input } = await fixture()
    await inventory.entry({ ...input(3, 'purchase'), unitCost: '10' })
    const outgoing = input(1, 'exchange-out')
    const incoming = input(1, 'exchange-in', target.id)
    await expect(inventory.exchange(outgoing, { ...incoming, unitCost: '' })).rejects.toThrow('dos decimales')
    expect(await db.movement.count({ where: { stockId: origin.id } })).toBe(1)
    expect((await db.stock.findUniqueOrThrow({ where: { id: origin.id } })).quantity).toBe(3)
    expect((await db.stock.findUniqueOrThrow({ where: { id: target.id } })).quantity).toBe(0)
    const exchange = await inventory.exchange(outgoing, { ...incoming, unitCost: '7.95' })
    expect(exchange.received.originalId).toBe(exchange.issued.id)
  })

  it('conserva costo, antigüedad y movimiento original al devolver y revertir', async () => {
    const { input } = await fixture()
    const original = await inventory.entry({ ...input(4, 'purchase'), unitCost: '4.60' })
    const sale = await inventory.issue({ ...input(1, 'sale'), kind: 'SALE', salePrice: '12' })
    const returned = await inventory.returnFromSale(input(1, 'customer-return'), sale.id)
    const issue = await inventory.issue({ ...input(1, 'gift'), kind: 'ISSUE' })
    const reversed = await inventory.reverse(input(1, 'adjustment-in'), issue.id)
    expect([returned.originalId, reversed.originalId]).toEqual([sale.id, issue.id])
    const layers = await db.layer.findMany({ where: { movementId: { in: [returned.id, reversed.id] } } })
    expect(layers.every(layer => layer.receivedAt.getTime() === original.occurredAt.getTime()
      && layer.originSequence === original.id && layer.unitCost.eq('4.60'))).toBe(true)
    expect(await db.movement.findUnique({ where: { id: issue.id } })).toEqual(issue)
    const added = await inventory.entry({ ...input(2, 'purchase'), unitCost: '13.20' })
    const removed = await inventory.reverse(input(2, 'adjustment-out'), added.id)
    expect(removed).toMatchObject({ kind: 'REVERSAL_OUT', originalId: added.id })
    const allocation = await db.allocation.findFirstOrThrow({ where: { movementId: removed.id }, include: { layer: true } })
    expect(allocation.layer).toMatchObject({ movementId: added.id, remaining: 0 })
    await expect(inventory.reverse(input(2, 'adjustment-out'), added.id)).rejects.toThrow('ya tiene una reversión')
  })

  it('exige el permiso y audita el costo confirmado antes de sumar existencias', async () => {
    const { id, origin } = await fixture()
    const incident = await inventory.recordUnknownReturn({
      stockId: origin.id, operatorId: id, description: 'No se encontró el ingreso original', quantity: 2,
    })
    const input = { operatorId: id, reasonId: 'customer-return', reason: 'Costo documentado', unitCost: '11.25' }
    await expect(inventory.confirmReturnCost(incident.id, input)).rejects.toMatchObject({ code: 'P2025' })
    expect((await db.stock.findUniqueOrThrow({ where: { id: origin.id } })).quantity).toBe(0)
    await db.rolePermission.create({ data: { roleId: id, permissionId: 'inventory.cost.confirm' } })
    const movement = await inventory.confirmReturnCost(incident.id, input)
    const record = await db.costConfirmation.findUniqueOrThrow({ where: { incidentId: incident.id } })
    expect(record).toMatchObject({
      movementId: movement.id, previousCost: null, confirmedCost: new Prisma.Decimal('11.25'),
      operatorId: id, reason: input.reason,
    })
    expect((await db.stock.findUniqueOrThrow({ where: { id: origin.id } })).quantity).toBe(2)
    await expect(inventory.confirmReturnCost(incident.id, input)).rejects.toThrow('no admite confirmación')
  })
})
