import { describe, expect, it } from 'vitest'
import { formatBolivianos, variantPriceSummary } from '../src/features/inventory/catalog-presentation'

describe('precios del catálogo', () => {
  it('presenta bolivianos con dos decimales sin redondear', () => {
    expect(formatBolivianos('1000')).toBe('Bs. 1.000,00')
    expect(formatBolivianos('12.5')).toBe('Bs. 12,50')
    expect(formatBolivianos('12.251')).toBe('Sin precio')
  })
  it('resume únicamente precios reales de variantes', () => {
    expect(variantPriceSummary([{ salePrice: '12.5' }, { salePrice: '12.50' }])).toBe('Bs. 12,50')
    expect(variantPriceSummary([{ salePrice: '12' }, { salePrice: '15' }])).toBe('Consultar ficha')
    expect(variantPriceSummary([{ salePrice: null }])).toBe('Sin precio')
  })
})
