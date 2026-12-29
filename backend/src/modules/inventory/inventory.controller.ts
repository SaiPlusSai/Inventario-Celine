import { BadRequestException, Body, Controller, ForbiddenException, Headers, HttpCode, Inject,
  Post, UnprocessableEntityException, UseFilters, UseGuards } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import type { Prisma } from '@prisma/client'
import { AccessDatabaseFilter, DesktopGuard } from '../access/access.controller'
import { AccessService, administratorRole } from '../access/access.service'
import { parseMoney } from '../../infrastructure/database'
import { InventoryPersistence, InventoryRuleError } from '../../infrastructure/inventory-persistence'
import { inventoryInput, inventoryPermissions, type InventoryCommand } from './inventory-input'

const [readPermission, catalogPermission, movementPermission] = inventoryPermissions
const catalogActions = ['product', 'taxonomy', 'reason', 'photoAdd']
const readActions = ['catalog', 'snapshot', 'photoRead']
const productInclude = {
  variants: { orderBy: [{ color: 'asc' }, { size: 'asc' }] },
  photos: { select: { id: true }, orderBy: { id: 'asc' } },
  category: true,
  brand: true,
} satisfies Prisma.ProductInclude
const stockLabel = { variant: { include: { product: { select: { name: true, code: true, salePrice: true } } } } } as const
const builtInReasons = ['sale', 'transfer-in', 'transfer-out', 'exchange-in', 'exchange-out',
  'adjustment-in', 'adjustment-out', 'customer-return']

@Controller('access/inventory')
@UseGuards(DesktopGuard)
@UseFilters(AccessDatabaseFilter)
export class InventoryController {
  constructor(@Inject(AccessService) private readonly access: AccessService) {}

  @Post()
  @HttpCode(200)
  async handle(@Headers('authorization') authorization: string | undefined, @Body() body: unknown) {
    const parsed = inventoryInput.safeParse(body)
    if (!parsed.success) {
      throw new BadRequestException('Revisa los datos. Las cantidades deben ser enteras positivas y los importes admiten hasta dos decimales.')
    }
    const input = parsed.data
    const permission = readActions.includes(input.action) ? readPermission
      : catalogActions.includes(input.action) ? catalogPermission
        : input.action === 'confirmCost' ? 'inventory.cost.confirm' : movementPermission
    const { operator, selected } = await this.access.identity(authorization, permission)
    try {
      return await this.execute(input, operator.id, selected, operator.roleId === administratorRole)
    } catch (error) {
      if (error instanceof InventoryRuleError) throw new UnprocessableEntityException(error.message)
      throw error
    }
  }

  private async execute(input: InventoryCommand, operatorId: string, branchId: string | null, general: boolean) {
    const db = this.access.db
    switch (input.action) {
      case 'catalog': {
        const [products, categories, brands, reasons] = await Promise.all([
          db.product.findMany({ include: productInclude, orderBy: [{ name: 'asc' }, { id: 'asc' }] }),
          db.category.findMany({ orderBy: { name: 'asc' } }),
          db.brand.findMany({ orderBy: { name: 'asc' } }),
          db.reason.findMany({ orderBy: { name: 'asc' } }),
        ])
        return { products, categories, brands, reasons }
      }
      case 'taxonomy': {
        const row = { name: input.name }
        if (input.id) return input.kind === 'category' ? db.category.update({ where: { id: input.id }, data: row })
          : db.brand.update({ where: { id: input.id }, data: row })
        return input.kind === 'category' ? db.category.create({ data: { ...row, id: randomUUID() } })
          : db.brand.create({ data: { ...row, id: randomUUID() } })
      }
      case 'product': return this.saveProduct(input)
      case 'reason': {
        if (input.id && builtInReasons.includes(input.id)) throw new BadRequestException('Este motivo se usa en un flujo específico.')
        const data = { name: input.name, active: input.active }
        return input.id ? db.reason.update({ where: { id: input.id }, data })
          : db.reason.create({ data: { ...data, isEntry: input.isEntry, id: randomUUID() } })
      }
      case 'photoAdd': {
        await db.productPhoto.create({ data: { id: input.photoId, productId: input.productId, relativePath: input.photoId + '.jpg' } })
        return { saved: true }
      }
      case 'photoRead': return db.productPhoto.findUniqueOrThrow({
        where: { id: input.photoId }, select: { relativePath: true },
      })
    }

    if (!branchId) throw new ForbiddenException('Selecciona una sucursal activa.')
    if (input.action === 'snapshot') {
      if (input.branchId !== branchId) throw new ForbiddenException('La sucursal solicitada no es la sucursal activa.')
      return this.snapshot(branchId, input)
    }

    const inventory = new InventoryPersistence(db)
    if (input.action === 'confirmCost') {
      const incident = await db.incident.findUniqueOrThrow({ where: { id: input.incidentId }, include: { stock: true } })
      this.checkBranch(incident.stock.branchId, branchId)
      await inventory.confirmReturnCost(incident.id, {
        operatorId, unitCost: input.unitCost, reason: input.reason, reasonId: 'customer-return',
      })
      return { saved: true }
    }

    if (input.action === 'reverse') {
      const original = await db.movement.findUniqueOrThrow({ where: { id: input.originalId }, include: { stock: true } })
      this.checkBranch(original.stock.branchId, branchId)
      if (original.kind === 'TRANSFER_OUT' || original.kind === 'EXCHANGE_OUT') {
        await inventory.reverseLinked(original.id, operatorId, input.notes, general)
      } else {
        const reasonId = ['ENTRY', 'RETURN'].includes(original.kind) ? 'adjustment-out' : 'adjustment-in'
        await inventory.reverse({ stockId: original.stockId, quantity: original.quantity, operatorId, reasonId, notes: input.notes }, original.id)
      }
      return { saved: true }
    }

    const stock = await db.stock.findUniqueOrThrow({ where: { id: input.stockId } })
    this.checkBranch(stock.branchId, branchId)
    const { stockId, quantity, notes } = input
    const move = { stockId, operatorId, quantity, notes }
    switch (input.action) {
      case 'entry':
        if (builtInReasons.includes(input.reasonId) && input.reasonId !== 'adjustment-in') throw new BadRequestException('Usa el flujo específico para ese motivo.')
        await inventory.entry({ ...move, reasonId: input.reasonId, unitCost: input.unitCost })
        break
      case 'issue':
        if (builtInReasons.includes(input.reasonId) && input.reasonId !== 'adjustment-out') throw new BadRequestException('Usa el flujo específico para ese motivo.')
        await inventory.issue({ ...move, reasonId: input.reasonId, kind: 'ISSUE' })
        break
      case 'sale': await inventory.issue({ ...move, reasonId: 'sale', kind: 'SALE', salePrice: input.salePrice }); break
      case 'send':
        if (await db.branch.count() !== 2) throw new BadRequestException('El traslado requiere las dos sucursales configuradas.')
        await inventory.sendTransfer({ ...move, reasonId: 'transfer-out' })
        break
      case 'receive':
        if (await db.branch.count() !== 2) throw new BadRequestException('El traslado requiere las dos sucursales configuradas.')
        await inventory.receiveTransfer({ ...move, reasonId: 'transfer-in' }, input.originalId)
        break
      case 'exchange': {
        const incoming = await db.stock.findUniqueOrThrow({ where: { id: input.incomingStockId } })
        this.checkBranch(incoming.branchId, branchId)
        await inventory.exchange({ ...move, reasonId: 'exchange-out' }, {
          stockId: incoming.id, operatorId, reasonId: 'exchange-in', quantity: input.incomingQuantity, unitCost: input.unitCost, notes,
        })
        break
      }
      case 'return': await inventory.returnFromSale({ ...move, reasonId: 'customer-return' }, input.originalId); break
      case 'unknownReturn': await inventory.recordUnknownReturn({ stockId, quantity, operatorId, description: input.description }); break
    }
    return { saved: true }
  }

  private checkBranch(resourceBranch: string, activeBranch: string) {
    if (resourceBranch !== activeBranch) throw new ForbiddenException('El recurso no pertenece a la sucursal activa.')
  }

  private saveProduct(input: Extract<InventoryCommand, { action: 'product' }>) {
    const { id, name, code, categoryId, brandId, description, salePrice, variants } = input
    return this.access.db.$transaction(async tx => {
      const data = { name, code, categoryId, brandId, description: description || null, salePrice: parseMoney(salePrice) }
      const product = id ? await tx.product.update({ where: { id }, data }) : await tx.product.create({ data: { ...data, id: randomUUID() } })
      const branches = await tx.branch.findMany({ select: { id: true } })
      const existing = new Map((id ? await tx.variant.findMany({ where: { productId: product.id } }) : []).map(row => [row.id, row]))
      const additions: Prisma.VariantCreateManyInput[] = []
      for (const item of variants) {
        const { color, size, code, salePrice } = item
        const values = { color, size, code: code || null, salePrice: salePrice === undefined ? null : parseMoney(salePrice) }
        if (item.id) {
          const old = existing.get(item.id)
          if (!old) throw new BadRequestException('La variante editada no pertenece al producto.')
          if (old.color !== color || old.size !== size || old.code !== values.code ||
            old.salePrice?.toString() !== values.salePrice?.toString()) {
            await tx.variant.update({ where: { id: item.id, productId: product.id }, data: values })
          }
        } else {
          additions.push({ ...values, id: randomUUID(), productId: product.id })
        }
      }
      if (additions.length) await tx.variant.createMany({ data: additions })
      const ids = [...existing.keys(), ...additions.map(variant => variant.id)]
      if (branches.length && ids.length) await tx.stock.createMany({
        data: ids.flatMap(variantId => branches.map(branch => ({ branchId: branch.id, variantId }))), skipDuplicates: true,
      })
      return { id: product.id }
    }, { timeout: 40000, maxWait: 10000 })
  }

  private async snapshot(branchId: string, input: Extract<InventoryCommand, { action: 'snapshot' }>) {
    const db = this.access.db
    const { historyPage, search, kind } = input
    const matching = search ? {
      OR: [{ variant: { code: { contains: search, mode: 'insensitive' as const } } },
        { variant: { product: { OR: [{ code: { contains: search, mode: 'insensitive' as const } },
          { name: { contains: search, mode: 'insensitive' as const } }] } } }],
    } : {}
    const twoBranches = await db.branch.count() === 2
    const [stocks, fetched, shipments, incidents, reasons] = await Promise.all([
      db.stock.findMany({ where: { branchId }, include: stockLabel, orderBy: { id: 'asc' } }),
      db.movement.findMany({
        where: { stock: { branchId, ...matching }, kind }, orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }], skip: historyPage * 30, take: 31,
        include: {
          stock: { include: stockLabel }, reason: true, operator: { select: { username: true } },
          allocations: { include: { layer: true } }, layers: true,
          related: { select: { id: true, kind: true } },
        },
      }),
      db.movement.findMany({
        where: { kind: 'TRANSFER_OUT', stock: twoBranches ? undefined : { branchId }, related: { none: { kind: 'REVERSAL_IN' } } },
        select: { id: true, quantity: true, stock: { include: stockLabel }, occurredAt: true,
          related: { where: { kind: 'TRANSFER_IN' }, select: { quantity: true } } },
        orderBy: { id: 'desc' },
      }),
      db.incident.findMany({
        where: { stock: { branchId }, kind: 'RETURN_COST_UNKNOWN', status: 'OPEN' },
        orderBy: { id: 'desc' }, include: { stock: { include: stockLabel } },
      }),
      db.reason.findMany({ where: { active: true }, orderBy: { name: 'asc' } }),
    ])
    const pending = shipments.map(shipment => ({
      id: shipment.id, variantId: shipment.stock.variantId,
      product: shipment.stock.variant.product.name, date: shipment.occurredAt,
      color: shipment.stock.variant.color, size: shipment.stock.variant.size,
      direction: shipment.stock.branchId === branchId ? 'outgoing' : 'incoming',
      quantity: shipment.quantity - shipment.related.reduce((total, row) => total + row.quantity, 0),
    })).filter(shipment => shipment.quantity > 0)
    return { stocks, history: fetched.slice(0, 30), hasNext: fetched.length > 30, pending, incidents, reasons }
  }
}

