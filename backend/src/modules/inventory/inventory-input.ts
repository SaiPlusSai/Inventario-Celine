import { z } from 'zod'

const id = z.string().min(1).max(128)
const title = z.string().trim().min(1).max(100)
const optionalText = z.string().trim().max(600).optional()
const money = z.string().max(24).regex(/^\d+(?:\.\d{1,2})?(?![\s\S])/)
const count = z.number().int().min(1).max(2_147_483_647)
const variant = z.strictObject({
  id: id.optional(), color: title, size: title, code: optionalText, salePrice: money.optional(),
})
const movement = { stockId: count, quantity: count, notes: optionalText }

export const inventoryInput = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('catalog') }),
  z.strictObject({ action: z.literal('snapshot'), branchId: id, historyPage: z.number().int().min(0).max(100000).default(0),
    search: z.string().trim().max(100).optional(), kind: z.enum(['ENTRY', 'ISSUE', 'SALE', 'TRANSFER_OUT', 'TRANSFER_IN',
      'EXCHANGE_OUT', 'EXCHANGE_IN', 'RETURN', 'REVERSAL_IN', 'REVERSAL_OUT']).optional() }),
  z.strictObject({ action: z.literal('taxonomy'), kind: z.enum(['category', 'brand']), id: id.optional(), name: title }),
  z.strictObject({ action: z.literal('product'), id: id.optional(), name: title, code: title,
    categoryId: id, brandId: id.nullable(), description: optionalText, salePrice: money,
    variants: z.array(variant).min(1).max(150) }),
  z.strictObject({ action: z.literal('reason'), id: id.optional(), name: title, isEntry: z.boolean(), active: z.boolean() }),
  z.strictObject({ action: z.literal('photoAdd'), productId: id, photoId: z.uuid() }),
  z.strictObject({ action: z.literal('photoRead'), photoId: z.uuid() }),
  z.strictObject({ action: z.literal('entry'), ...movement, reasonId: id, unitCost: money }),
  z.strictObject({ action: z.literal('issue'), ...movement, reasonId: id }),
  z.strictObject({ action: z.literal('sale'), ...movement, salePrice: money }),
  z.strictObject({ action: z.literal('send'), ...movement }),
  z.strictObject({ action: z.literal('receive'), ...movement, originalId: count }),
  z.strictObject({ action: z.literal('exchange'), ...movement, incomingStockId: count, incomingQuantity: count, unitCost: money }),
  z.strictObject({ action: z.literal('return'), ...movement, originalId: count }),
  z.strictObject({ action: z.literal('unknownReturn'), ...movement, description: z.string().trim().min(1).max(600) }),
  z.strictObject({ action: z.literal('confirmCost'), incidentId: count, reason: z.string().trim().min(1).max(600), unitCost: money }),
  z.strictObject({ action: z.literal('reverse'), originalId: count, notes: z.string().trim().min(1).max(600) }),
])

export type InventoryInput = z.input<typeof inventoryInput>
export type InventoryCommand = z.output<typeof inventoryInput>
export const inventoryPermissions = ['inventory.read', 'inventory.catalog.manage', 'inventory.movements.manage'] as const
