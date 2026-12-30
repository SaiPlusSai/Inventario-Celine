import type { Variant } from './inventory-service'

export function formatBolivianos(value: string | null | undefined) {
  if (value == null || !/^\d+(?:\.\d{1,2})?$/.test(value)) return 'Sin precio'
  const [whole, fraction = ''] = value.split('.')
  return `Bs. ${whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${fraction.padEnd(2, '0')}`
}

export function variantPriceSummary(variants: Pick<Variant, 'salePrice'>[]) {
  const prices = new Set(variants.map(variant => variant.salePrice == null ? null : formatBolivianos(variant.salePrice)))
  if (prices.size === 0 || (prices.size === 1 && prices.has(null))) return 'Sin precio'
  if (prices.size === 1) return [...prices][0] ?? 'Sin precio'
  return 'Consultar ficha'
}
