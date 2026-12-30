import { BadRequestException, Body, ConflictException, Controller, ForbiddenException, Headers, HttpCode, Inject,
  Post, UnprocessableEntityException, UseFilters, UseGuards } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import { Prisma } from '@prisma/client'
import { AccessDatabaseFilter, DesktopGuard } from '../access/access.controller'
import { AccessService, administratorRole } from '../access/access.service'
import { parseMoney } from '../../infrastructure/database'
import { InventoryPersistence, InventoryRuleError } from '../../infrastructure/inventory-persistence'
import { inventoryInput, inventoryPermissions, type InventoryCommand } from './inventory-input'

const [readPermission, catalogPermission, movementPermission] = inventoryPermissions
const catalogActions = ['product', 'taxonomy', 'taxonomyDelete', 'reason', 'reasonsList', 'photoAdd']
const readActions = ['catalog', 'snapshot', 'photoRead', 'productDetail', 'stockOptions', 'taxonomyList', 'taxonomyDetail']
const taxonomySelect = { id: true, name: true, _count: { select: { products: true } } } as const
const productInclude = {
  variants: { select: { id: true, color: true, size: true, code: true, salePrice: true }, orderBy: [{ color: 'asc' }, { size: 'asc' }] },
  photos: { select: { id: true }, orderBy: { id: 'asc' } },
  category: true,
  brand: true,
} satisfies Prisma.ProductInclude
const stockLabel = { variant: { select: { id: true, color: true, size: true, code: true, salePrice: true,
  product: { select: { name: true, code: true, salePrice: true } },
} } } as const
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
        const dir = input.descending ? 'desc' : 'asc'
        const order = { name: { name: dir }, category: { category: { name: dir } }, brand: { brand: { name: dir } },
          variants: { variants: { _count: dir } } } satisfies Record<string, Prisma.ProductOrderByWithRelationInput>
        const contains = input.search ? { contains: escapeLike(input.search), mode: 'insensitive' as const } : undefined
        const where = { categoryId: input.categoryId, brandId: input.brandId, OR: contains ? [{ name: contains }, { code: contains }, { brand: { name: contains } }] : undefined }
        const [products, categories, brands, reasons, total] = await Promise.all([
          db.product.findMany({ where, include: productInclude, orderBy: [order[input.sort ?? 'name'], { id: 'asc' }],
            ...(input.page === undefined ? {} : { skip: input.page * 8, take: 8 }) }),
          db.category.findMany({ orderBy: { name: 'asc' } }),
          db.brand.findMany({ orderBy: { name: 'asc' } }),
          input.page === undefined ? db.reason.findMany({ orderBy: { name: 'asc' } }) : undefined,
          input.page === undefined ? undefined : db.product.count({ where }),
        ])
        return { products, categories, brands, reasons, total: total ?? products.length }
      }
      case 'reasonsList': return db.reason.findMany({ orderBy: { name: 'asc' } })
      case 'productDetail': return db.product.findUniqueOrThrow({ where: { id: input.id }, include: productInclude })
      case 'taxonomyList': return input.kind === 'category'
        ? db.category.findMany({ select: taxonomySelect, orderBy: [{ name: 'asc' }, { id: 'asc' }] })
        : db.brand.findMany({ select: taxonomySelect, orderBy: [{ name: 'asc' }, { id: 'asc' }] })
      case 'taxonomyDetail': return input.kind === 'category'
        ? db.category.findUniqueOrThrow({ where: { id: input.id }, select: taxonomySelect })
        : db.brand.findUniqueOrThrow({ where: { id: input.id }, select: taxonomySelect })
      case 'taxonomyDelete': {
        const associated = input.kind === 'category'
          ? await db.product.count({ where: { categoryId: input.id } })
          : await db.product.count({ where: { brandId: input.id } })
        if (associated) throw new ConflictException('No se puede eliminar porque tiene productos asociados.')
        try {
          if (input.kind === 'category') await db.category.delete({ where: { id: input.id } })
          else await db.brand.delete({ where: { id: input.id } })
        } catch (error) {
          if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2003', 'P2014'].includes(error.code)) {
            throw new ConflictException('No se puede eliminar porque tiene productos asociados.')
          }
          throw error
        }
        return { deleted: true }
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
    if (input.action === 'stockOptions' || input.action === 'snapshot') {
      if (input.branchId !== branchId) throw new ForbiddenException('La sucursal solicitada no es la sucursal activa.')
      if (input.action === 'stockOptions') {
        return db.stock.findMany({ where: { branchId }, include: stockLabel, orderBy: { id: 'asc' } })
      }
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
    const { id, name, code, categoryId, brandId, description, variants } = input
    return this.access.db.$transaction(async tx => {
      const data = { name, code, categoryId, brandId, description: description || null }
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
    const wantsStock = input.view !== 'history'
    const [stockPage, fetched, pending, incidents, reasons] = await Promise.all([
      wantsStock ? this.stockPage(branchId, input) : { stocks: [], total: 0 },
      input.view !== 'stock' ? db.movement.findMany({
        where: { stock: { branchId, ...matching }, kind }, orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }], skip: historyPage * 30, take: 31,
        include: {
          stock: { include: stockLabel }, reason: true, operator: { select: { username: true } },
          allocations: { include: { layer: true } }, layers: true,
          related: { select: { id: true, kind: true } },
        },
      }) : [],
      wantsStock ? this.pendingShipments(branchId) : [],
      wantsStock ? db.incident.findMany({
        where: { stock: { branchId }, kind: 'RETURN_COST_UNKNOWN', status: 'OPEN' },
        orderBy: { id: 'desc' }, include: { stock: { include: stockLabel } },
      }) : [],
      wantsStock ? db.reason.findMany({ where: { active: true }, orderBy: { name: 'asc' } }) : [],
    ])
    return { stocks: stockPage.stocks, stockTotal: stockPage.total, history: fetched.slice(0, 30),
      hasNext: fetched.length > 30, pending, incidents, reasons }
  }

  private pendingShipments(branchId: string) {
    return this.access.db.$queryRaw<{
      id: number; variantId: string; product: string; date: Date; color: string; size: string
      direction: 'incoming' | 'outgoing'; quantity: number
    }[]>`
      SELECT m.id, s."variantId", p.name AS product, m."occurredAt" AS date, v.color, v.size,
        CASE WHEN s."branchId" = ${branchId} THEN 'outgoing' ELSE 'incoming' END AS direction,
        (m.quantity - received.quantity)::int AS quantity
      FROM "Movement" m
      JOIN "Stock" s ON s.id = m."stockId"
      JOIN "Variant" v ON v.id = s."variantId"
      JOIN "Product" p ON p.id = v."productId"
      CROSS JOIN LATERAL (
        SELECT COALESCE(sum(r.quantity), 0) AS quantity FROM "Movement" r
        WHERE r."originalId" = m.id AND r.kind = 'TRANSFER_IN'
      ) received
      WHERE m.kind = 'TRANSFER_OUT' AND m.quantity > received.quantity
        AND (s."branchId" = ${branchId} OR (SELECT count(*) FROM "Branch") = 2)
        AND NOT EXISTS (
          SELECT 1 FROM "Movement" r WHERE r."originalId" = m.id AND r.kind = 'REVERSAL_IN'
        )
      ORDER BY m.id DESC
    `
  }

  private async stockPage(branchId: string, input: Extract<InventoryCommand, { action: 'snapshot' }>) {
    const db = this.access.db
    const where = { branchId }
    const dir = input.descending ? 'desc' : 'asc'
    const order = {
      product: { variant: { product: { name: dir } } }, color: { variant: { color: dir } },
      size: { variant: { size: dir } }, quantity: { quantity: dir },
    } satisfies Record<string, Prisma.StockOrderByWithRelationInput>
    if (input.stockSearch) {
      const columns = { product: Prisma.sql`p.name`, color: Prisma.sql`v.color`, size: Prisma.sql`v.size`, quantity: Prisma.sql`s.quantity` }
      const direction = input.descending ? Prisma.sql`DESC` : Prisma.sql`ASC`
      const sorting = input.stockSort ? Prisma.sql`${columns[input.stockSort]} ${direction},` : Prisma.empty
      const window = input.stockPage === undefined ? Prisma.empty : Prisma.sql`LIMIT 12 OFFSET ${input.stockPage * 12}`
      const [match] = await db.$queryRaw<{ ids: number[]; total: number }[]>`
        WITH matches AS (
          SELECT s.id, row_number() OVER (ORDER BY ${sorting} s.id) AS position FROM "Stock" s
          JOIN "Variant" v ON v.id = s."variantId"
          JOIN "Product" p ON p.id = v."productId"
          WHERE s."branchId" = ${branchId} AND (
            strpos(lower(p.name || ' · ' || v.color || ' / ' || v.size), lower(${input.stockSearch})) > 0
            OR strpos(lower(p.code), lower(${input.stockSearch})) > 0)
        )
        SELECT ARRAY(SELECT id FROM matches ORDER BY position ${window}) AS ids, count(*)::int AS total
        FROM matches
      `
      const rows = await db.stock.findMany({ where: { branchId, id: { in: match.ids } }, include: stockLabel })
      const byId = new Map(rows.map(row => [row.id, row]))
      return { stocks: match.ids.flatMap(id => byId.get(id) ?? []), total: match.total }
    }
    const [stocks, total] = await Promise.all([
      db.stock.findMany({ where, include: stockLabel, orderBy: [...(input.stockSort ? [order[input.stockSort]] : []), { id: 'asc' }],
        ...(input.stockPage === undefined ? {} : { skip: input.stockPage * 12, take: 12 }) }),
      input.stockPage === undefined ? undefined : db.stock.count({ where }),
    ])
    return { stocks, total: total ?? stocks.length }
  }
}

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, '\\$&')
}

