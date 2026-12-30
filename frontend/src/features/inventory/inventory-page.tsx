import { useDeferredValue, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { SortingState } from '@tanstack/react-table'
import type { Session } from '@seline/desktop/contract'
import { Button } from '../../components/button'
import { PageHeading } from '../../components/page-heading'
import { ViewState } from '../../components/view-state'
import { CatalogPage } from './catalog-page'
import { StockPage, movementTitles } from './stock-page'
import { inventoryCall, type MovementFilter, type Snapshot } from './inventory-service'
import { refreshCatalog } from './catalog-query'

export function InventoryPage({ session, panel }: { session: Session; panel: 'catalog' | 'stock' | 'history' }) {
  const queryClient = useQueryClient()
  const refresh = async () => {
    if (panel === 'catalog') return refreshCatalog(queryClient)
    const key = { predicate: ({ queryKey }: { queryKey: readonly unknown[] }) =>
      queryKey[0] === 'inventory' && queryKey[1] !== 'photo' &&
      (queryKey[1] === 'snapshot' || queryKey[1] === 'stockOptions' || queryKey[1] === 'reasonsList') }
    await queryClient.cancelQueries({ ...key, type: 'inactive' })
    queryClient.removeQueries({ ...key, type: 'inactive' })
    await queryClient.invalidateQueries(key)
  }
  if (panel === 'catalog') return <CatalogPage username={session.username} refresh={refresh}
    canEdit={session.permissions.includes('inventory.catalog.manage')} />
  return <BranchInventory session={session} panel={panel} refresh={refresh} />
}

function BranchInventory({ session, panel, refresh }: {
  session: Session; panel: 'stock' | 'history'; refresh: () => Promise<unknown>
}) {
  const [historyPage, setHistoryPage] = useState(0)
  const [search, setSearch] = useState('')
  const [draftSearch, setDraftSearch] = useState('')
  const [kind, setKind] = useState<MovementFilter | ''>('')
  const [stockSearch, setStockSearch] = useState('')
  const [stockPage, setStockPage] = useState(0)
  const [sorting, setSorting] = useState<SortingState>([])
  const term = useDeferredValue(stockSearch.trim())
  const stockSort = sorting[0]?.id as 'product' | 'color' | 'size' | 'quantity' | undefined
  const branch = session.activeBranchId
  const snapshot = useQuery({
    queryKey: ['inventory', 'snapshot', session.username, branch, panel, historyPage, search, kind, stockPage, term, stockSort, sorting[0]?.desc],
    enabled: Boolean(branch), retry: false, staleTime: 10_000,
    placeholderData: (previous, query) => query?.queryKey[3] === branch && query.queryKey[4] === panel ? previous : undefined,
    queryFn: () => {
      if (!branch) throw new Error('Selecciona una sucursal activa.')
      return inventoryCall<Snapshot>({ action: 'snapshot', branchId: branch, view: panel, historyPage,
        search: search || undefined, kind: kind || undefined, stockPage,
        stockSearch: term || undefined, stockSort, descending: sorting[0]?.desc })
    },
  })
  const title = panel === 'stock' ? 'Inventario' : 'Movimientos'
  if (!branch) return <section><PageHeading title={title} />
    <ViewState kind="empty">Selecciona una sucursal activa para consultar sus datos.</ViewState></section>
  const query = snapshot
  const filters = panel === 'history' && <form className="inventory-card inventory-filters" onSubmit={event => {
    event.preventDefault()
    setHistoryPage(0)
    setSearch(draftSearch)
  }}>
    <label>Buscar movimiento<input type="search" value={draftSearch} maxLength={100} onChange={event => setDraftSearch(event.target.value)} /></label>
    <label>Tipo de movimiento<select value={kind} onChange={event => {
      setHistoryPage(0)
      setKind(event.target.value as MovementFilter | '')
    }}><option value="">Todos</option>{Object.entries(movementTitles).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
    <Button tone="secondary" type="submit">Buscar</Button>
  </form>
  if (query.error) return <section>
    <PageHeading title={title} />
    <ViewState kind="error">{query.error.message}</ViewState>
    <Button className="state-retry" type="button" onClick={() => void query.refetch()}>Volver a intentar</Button>
  </section>
  if (query.isPending) return <><PageHeading title={title} />{filters}<ViewState kind="loading">Cargando {title.toLowerCase()}…</ViewState></>
  const stockFilter = <label>Buscar variante<input type="search" maxLength={100} value={stockSearch}
    onChange={event => { setStockSearch(event.target.value); setStockPage(0) }} /></label>
  return <StockPage panel={panel} snapshot={query.data} refresh={refresh}
    historyPage={historyPage} setHistoryPage={setHistoryPage} canMove={session.permissions.includes('inventory.movements.manage')}
    canConfirm={session.permissions.includes('inventory.cost.confirm')}
    canManageReasons={session.permissions.includes('inventory.catalog.manage')} filters={filters}
    branchId={branch} username={session.username} stockFilter={stockFilter} stockPage={stockPage} setStockPage={setStockPage}
    updating={snapshot.isFetching && snapshot.isPlaceholderData}
    serverSort={{ state: sorting, change: update => { setSorting(update); setStockPage(0) } }} />
}
