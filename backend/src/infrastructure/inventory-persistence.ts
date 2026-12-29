import { MovementKind, type Movement, Prisma, type PrismaClient } from '@prisma/client'
import { parseMoney } from './database'

export class InventoryRuleError extends Error {}

type Transaction = Prisma.TransactionClient
const transactionOptions = { timeout: 40000, maxWait: 10000 }
type EntryKind = 'ENTRY' | 'EXCHANGE_IN' | 'RETURN'
type IssueKind = 'ISSUE' | 'SALE' | 'TRANSFER_OUT' | 'EXCHANGE_OUT'
type MovementInput = {
  stockId: number
  operatorId: string
  reasonId: string
  quantity: number
  notes?: string
}
type EntryInput = MovementInput & { unitCost: string }
type IssueInput = MovementInput & (
  { kind: Exclude<IssueKind, 'SALE'> } | { kind: 'SALE'; salePrice: string }
)

const entryKinds = new Set<MovementKind>([
  'ENTRY', 'EXCHANGE_IN', 'TRANSFER_IN', 'RETURN', 'REVERSAL_IN',
])

function requireQuantity(quantity: number) {
  if (!Number.isSafeInteger(quantity) || quantity <= 0 || quantity > 2147483647) {
    throw new InventoryRuleError('La cantidad debe ser un entero positivo válido.')
  }
}

async function lockStocks(tx: Transaction, ...stockIds: number[]) {
  const unique = [...new Set(stockIds)]
  const rows = await tx.$queryRaw<{ id: number }[]>`
    SELECT id FROM "Stock" WHERE id IN (${Prisma.join(unique)})
    ORDER BY id FOR UPDATE
  `
  if (rows.length !== unique.length) throw new InventoryRuleError('Existencia no encontrada.')
}

async function append(
  tx: Transaction, input: MovementInput, kind: MovementKind,
  details: { originalId?: number; salePrice?: Prisma.Decimal } = {},
) {
  requireQuantity(input.quantity)
  const stock = await tx.stock.findUniqueOrThrow({ where: { id: input.stockId } })
  const isEntry = entryKinds.has(kind)
  const reason = await tx.reason.findUniqueOrThrow({ where: { id: input.reasonId } })
  if (reason.isEntry !== isEntry || !reason.active) throw new InventoryRuleError('Motivo incompatible o inactivo.')
  const after = stock.quantity + (isEntry ? input.quantity : -input.quantity)
  if (after < 0) throw new InventoryRuleError('Stock insuficiente.')
  const movement = await tx.movement.create({
    data: { ...input, ...details, kind, before: stock.quantity, after },
  })
  await tx.stock.update({ where: { id: stock.id }, data: { quantity: after } })
  return movement
}

async function freshEntry(tx: Transaction, input: EntryInput, kind: EntryKind, originalId?: number) {
  const { unitCost: value, ...movementInput } = input
  const unitCost = parseMoney(value)
  const movement = await append(tx, movementInput, kind, { originalId })
  await tx.layer.create({
    data: {
      stockId: movement.stockId, movementId: movement.id,
      receivedAt: movement.occurredAt, originSequence: movement.id,
      unitCost, quantity: movement.quantity, remaining: movement.quantity,
    },
  })
  return movement
}

const fifoOrder: Prisma.LayerOrderByWithRelationInput[] = [
  { receivedAt: 'asc' }, { originSequence: 'asc' }, { id: 'asc' },
]

async function allocate(tx: Transaction, movement: Movement, sourceMovementId?: number) {
  const layers = await tx.layer.findMany({
    where: { stockId: movement.stockId, movementId: sourceMovementId, remaining: { gt: 0 } },
    orderBy: fifoOrder,
  })
  let pending = movement.quantity
  for (const layer of layers) {
    if (pending === 0) break
    const quantity = Math.min(layer.remaining, pending)
    await tx.layer.update({ where: { id: layer.id }, data: { remaining: { decrement: quantity } } })
    await tx.allocation.create({ data: { movementId: movement.id, layerId: layer.id, quantity } })
    pending -= quantity
  }
  if (pending !== 0) throw new InventoryRuleError('Los tramos del movimiento ya se consumieron o son insuficientes.')
}

async function issueLocked(tx: Transaction, input: IssueInput) {
  const { kind, ...movementInput } = input
  if ('salePrice' in movementInput) {
    const { salePrice: value, ...saleInput } = movementInput
    const salePrice = parseMoney(value)
    if (!salePrice.gt(0)) throw new InventoryRuleError('La venta requiere un precio positivo.')
    const movement = await append(tx, saleInput, kind, { salePrice })
    await allocate(tx, movement)
    return movement
  }
  const movement = await append(tx, movementInput, kind)
  await allocate(tx, movement)
  return movement
}

async function restore(tx: Transaction, input: MovementInput, originalId: number,
  kind: 'TRANSFER_IN' | 'RETURN' | 'REVERSAL_IN',
) {
  const movement = await append(tx, input, kind, { originalId })
  const allocations = await tx.allocation.findMany({
    where: { movementId: originalId },
    orderBy: [{ layer: { receivedAt: 'asc' } }, { layer: { originSequence: 'asc' } }, { id: 'asc' }],
    include: { layer: true, restorations: {
      where: { movement: { related: { none: { kind: 'REVERSAL_OUT' } } } }, select: { quantity: true },
    } },
  })
  let pending = input.quantity
  for (const allocation of allocations) {
    if (pending === 0) break
    const restored = allocation.restorations.reduce((sum, layer) => sum + layer.quantity, 0)
    const quantity = Math.min(allocation.quantity - restored, pending)
    if (quantity === 0) continue
    const layer = allocation.layer
    await tx.layer.create({
      data: {
        stockId: input.stockId, movementId: movement.id, sourceAllocationId: allocation.id,
        originalLayerId: layer.originalLayerId ?? layer.id, originSequence: layer.originSequence,
        receivedAt: layer.receivedAt, unitCost: layer.unitCost, quantity, remaining: quantity,
      },
    })
    pending -= quantity
  }
  if (pending !== 0) throw new InventoryRuleError('La cantidad supera el saldo disponible del movimiento original.')
  return movement
}

export class InventoryPersistence {
  constructor(private readonly db: PrismaClient) {}

  entry(input: EntryInput) {
    return this.db.$transaction(async tx => {
      await lockStocks(tx, input.stockId)
      return freshEntry(tx, input, 'ENTRY')
    }, transactionOptions)
  }

  issue(input: Extract<IssueInput, { kind: 'SALE' }> | (MovementInput & { kind: 'ISSUE' })) {
    return this.db.$transaction(async tx => {
      await lockStocks(tx, input.stockId)
      return issueLocked(tx, input)
    }, transactionOptions)
  }

  sendTransfer(input: MovementInput) {
    return this.db.$transaction(async tx => {
      await lockStocks(tx, input.stockId)
      return issueLocked(tx, { ...input, kind: 'TRANSFER_OUT' })
    }, transactionOptions)
  }

  async transferPending(originalId: number) {
    const shipment = await this.db.movement.findUniqueOrThrow({
      where: { id: originalId, kind: 'TRANSFER_OUT' },
      include: { related: { where: { kind: { in: ['TRANSFER_IN', 'REVERSAL_IN'] } }, select: { quantity: true, kind: true } } },
    })
    return shipment.related.some(move => move.kind === 'REVERSAL_IN')
      ? 0 : shipment.quantity - shipment.related.reduce((sum, receipt) => sum + receipt.quantity, 0)
  }

  receiveTransfer(input: MovementInput, originalId: number) {
    return this.db.$transaction(async tx => {
      const shipment = await tx.movement.findUniqueOrThrow({
        where: { id: originalId, kind: 'TRANSFER_OUT' }, include: { stock: true },
      })
      await lockStocks(tx, shipment.stockId, input.stockId)
      if (await tx.movement.findFirst({ where: { originalId, kind: 'REVERSAL_IN' } })) {
        throw new InventoryRuleError('El traslado fue revertido.')
      }
      const destination = await tx.stock.findUniqueOrThrow({ where: { id: input.stockId } })
      if (destination.branchId === shipment.stock.branchId || destination.variantId !== shipment.stock.variantId) {
        throw new InventoryRuleError('El destino debe corresponder a la misma variante en otra sucursal.')
      }
      return restore(tx, input, originalId, 'TRANSFER_IN')
    }, transactionOptions)
  }

  exchange(outgoing: MovementInput, incoming: EntryInput) {
    return this.db.$transaction(async tx => {
      await lockStocks(tx, outgoing.stockId, incoming.stockId)
      const issued = await issueLocked(tx, { ...outgoing, kind: 'EXCHANGE_OUT' })
      const received = await freshEntry(tx, incoming, 'EXCHANGE_IN', issued.id)
      return { issued, received }
    }, transactionOptions)
  }

  returnFromSale(input: MovementInput, originalId: number) {
    return this.db.$transaction(async tx => {
      await lockStocks(tx, input.stockId)
      await tx.movement.findUniqueOrThrow({ where: { id: originalId, stockId: input.stockId, kind: 'SALE' } })
      if (await tx.movement.findFirst({ where: { originalId, kind: 'REVERSAL_IN' } })) {
        throw new InventoryRuleError('La venta fue revertida.')
      }
      return restore(tx, input, originalId, 'RETURN')
    }, transactionOptions)
  }

  reverse(input: MovementInput, originalId: number) {
    return this.db.$transaction(async tx => {
      await lockStocks(tx, input.stockId)
      const original = await tx.movement.findUniqueOrThrow({
        where: { id: originalId, stockId: input.stockId, kind: { in: ['ENTRY', 'RETURN', 'ISSUE', 'SALE'] } },
      })
      if (input.quantity !== original.quantity) throw new InventoryRuleError('La reversión debe corresponder al movimiento original.')
      const previous = await tx.movement.findFirst({
        where: { originalId, kind: { in: ['REVERSAL_IN', 'REVERSAL_OUT'] } },
      })
      if (previous) throw new InventoryRuleError('El movimiento ya tiene una reversión.')
      if (original.kind !== 'ENTRY' && original.kind !== 'RETURN') return restore(tx, input, originalId, 'REVERSAL_IN')
      const reversal = await append(tx, input, 'REVERSAL_OUT', { originalId })
      await allocate(tx, reversal, originalId)
      return reversal
    }, transactionOptions)
  }

  reverseLinked(originalId: number, operatorId: string, notes: string, allowOtherBranch: boolean) {
    return this.db.$transaction(async tx => {
      const source = await tx.movement.findUniqueOrThrow({ where: { id: originalId }, include: { stock: true } })
      if (source.kind !== 'TRANSFER_OUT' && source.kind !== 'EXCHANGE_OUT') {
        throw new InventoryRuleError('Selecciona el movimiento de salida del traslado o intercambio.')
      }
      const involved = source.kind === 'TRANSFER_OUT'
        ? await tx.stock.findMany({ where: { variantId: source.stock.variantId }, select: { id: true } })
        : await tx.movement.findMany({ where: { originalId, kind: 'EXCHANGE_IN' }, select: { stock: { select: { id: true } } } }).then(rows => rows.map(row => row.stock))
      await lockStocks(tx, source.stockId, ...involved.map(stock => stock.id))
      const linked = await tx.movement.findMany({ where: { originalId } })
      if (linked.some(move => move.kind === 'REVERSAL_IN')) throw new InventoryRuleError('El movimiento ya tiene una reversión.')
      const entries = linked.filter(move => move.kind === 'TRANSFER_IN' || move.kind === 'EXCHANGE_IN')
      if (source.kind === 'EXCHANGE_OUT' && entries.length !== 1) throw new InventoryRuleError('Falta la entrada del intercambio.')
      if (source.kind === 'TRANSFER_OUT' && entries.length && !allowOtherBranch) {
        throw new InventoryRuleError('La reversión de un traslado recibido requiere acceso a ambas sucursales.')
      }
      for (const entry of entries) {
        const reversal = await append(tx, {
          stockId: entry.stockId, operatorId, quantity: entry.quantity, reasonId: 'adjustment-out', notes,
        }, 'REVERSAL_OUT', { originalId: entry.id })
        await allocate(tx, reversal, entry.id)
      }
      return restore(tx, { stockId: source.stockId, operatorId, quantity: source.quantity, reasonId: 'adjustment-in', notes }, originalId, 'REVERSAL_IN')
    }, transactionOptions)
  }

  recordUnknownReturn(input: {
    stockId: number; operatorId: string; description: string; quantity: number; originalId?: number
  }) {
    requireQuantity(input.quantity)
    return this.db.incident.create({ data: { ...input, kind: 'RETURN_COST_UNKNOWN' } })
  }

  confirmReturnCost(incidentId: number, input: {
    operatorId: string; reasonId: string; reason: string; unitCost: string
  }) {
    const confirmedCost = parseMoney(input.unitCost)
    return this.db.$transaction(async tx => {
      const operator = await tx.operator.findUniqueOrThrow({
        where: { id: input.operatorId, role: { grants: { some: { permissionId: 'inventory.cost.confirm' } } } },
      })
      const incident = await tx.incident.findUniqueOrThrow({ where: { id: incidentId, kind: 'RETURN_COST_UNKNOWN' } })
      await lockStocks(tx, incident.stockId)
      const pending = await tx.incident.updateMany({
        where: { id: incidentId, status: 'OPEN' }, data: { status: 'RESOLVED' },
      })
      if (pending.count !== 1 || incident.quantity === null) throw new InventoryRuleError('La incidencia no admite confirmación.')
      const movement = await freshEntry(tx, {
        stockId: incident.stockId, operatorId: operator.id, reasonId: input.reasonId,
        quantity: incident.quantity, unitCost: input.unitCost,
      }, 'RETURN', incident.originalId ?? undefined)
      await tx.costConfirmation.create({
        data: { incidentId, movementId: movement.id, operatorId: operator.id, confirmedCost, reason: input.reason },
      })
      return movement
    }, transactionOptions)
  }
}

