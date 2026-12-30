import { queryOptions, type QueryClient } from '@tanstack/react-query'
import { inventoryCall, type Catalog } from './inventory-service'

type CatalogFilters = {
  page?: number; search?: string; category?: string; brand?: string
  sort?: 'name' | 'category' | 'brand' | 'variants'; descending?: boolean
}

export function catalogQuery(username: string, filters: CatalogFilters = {}) {
  const { page = 0, search = '', category = '', brand = '', sort, descending } = filters
  return queryOptions({
    queryKey: ['inventory', 'catalog', username, page, search, category, brand, sort, descending],
    queryFn: () => inventoryCall<Catalog>({ action: 'catalog', page, search: search || undefined,
      categoryId: category || undefined, brandId: brand || undefined, sort, descending }),
    staleTime: 30_000, retry: false,
  })
}

export async function refreshCatalog(client: QueryClient) {
  const key = { predicate: ({ queryKey }: { queryKey: readonly unknown[] }) =>
    queryKey[0] === 'inventory' && queryKey[1] !== 'photo' }
  await client.cancelQueries({ ...key, type: 'inactive' })
  client.removeQueries({ ...key, type: 'inactive' })
  await client.invalidateQueries(key)
}

export function catalogSelection(params: URLSearchParams) {
  return { category: params.get('categoria') ?? '', brand: params.get('marca') ?? '' }
}

export function updateCatalogSelection(params: URLSearchParams, key: 'categoria' | 'marca', value: string) {
  const next = new URLSearchParams(params)
  if (value) next.set(key, value)
  else next.delete(key)
  next.delete('pagina')
  return next
}
