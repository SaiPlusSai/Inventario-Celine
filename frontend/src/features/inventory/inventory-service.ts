import type { InventoryInput } from '@seline/desktop/contract'
import { requestAccess } from '../access/access-service'

export type Reference = { id: string; name: string }
export type Reason = Reference & { isEntry: boolean; active: boolean }
export type Variant = { id: string; color: string; size: string; code: string | null; salePrice: string | null }
export type Product = Reference & {
  code: string; description: string | null; salePrice: string | null; category: Reference; brand: Reference | null
  variants: Variant[]; photos: { id: string }[]
}
export type Catalog = { products: Product[]; categories: Reference[]; brands: Reference[]; total: number }
export type Stock = { id: number; branchId: string; variantId: string; quantity: number; variant: Variant & {
  product: { name: string; code: string; salePrice: string | null }
} }
type Layer = { receivedAt: string; unitCost: string; quantity: number; originSequence: number }
export type Movement = {
  id: number; kind: string; stock: Stock; reason: Reason; operator: { username: string | null }
  quantity: number; before: number; after: number; occurredAt: string; notes: string | null
  salePrice: string | null; originalId: number | null; related: { id: number; kind: string }[]
  layers: Layer[]; allocations: { quantity: number; layer: Layer }[]
}
export type Snapshot = {
  stocks: Stock[]; stockTotal: number; history: Movement[]; hasNext: boolean; reasons: Reason[]
  pending: { id: number; variantId: string; product: string; color: string; size: string; date: string;
    direction: 'incoming' | 'outgoing'; quantity: number }[]
  incidents: { id: number; quantity: number; description: string; stock: Stock }[]
}
export type MovementFilter = NonNullable<Extract<InventoryInput, { action: 'snapshot' }>['kind']>
export async function inventoryCall<T>(input: InventoryInput): Promise<T> {
  return await requestAccess('inventory', input) as T
}
export const field = (data: FormData, name: string) => String(data.get(name) ?? '').trim()
export const stockLabel = (stock: Stock) => `${stock.variant.product.name} · ${stock.variant.color} / ${stock.variant.size}`
export const moneyPattern = '[0-9]+([.][0-9]{1,2})?'
const dateFormat = new Intl.DateTimeFormat('es', {
  dateStyle: 'short', timeStyle: 'short',
})
export const formatDate = (date: string) => dateFormat.format(new Date(date))
