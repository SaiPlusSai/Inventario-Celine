import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { Session } from '@seline/desktop/contract'
import { Button } from '../../components/button'
import { CatalogPage } from './catalog-page'
import { StockPage, movementTitles } from './stock-page'
import { inventoryCall, type Catalog, type MovementFilter, type Snapshot } from './inventory-service'

export function InventoryPage({ session, panel }: { session: Session; panel: 'catalog' | 'stock' | 'history' }) {
  const queryClient = useQueryClient()
  const [historyPage, setHistoryPage] = useState(0)
  const [search, setSearch] = useState('')
  const [draftSearch, setDraftSearch] = useState('')
  const [kind, setKind] = useState<MovementFilter | ''>('')
  const branch = session.activeBranchId
  const catalog = useQuery({
    queryKey: ['inventory', 'catalog', session.username], enabled: panel === 'catalog', retry: false,
    queryFn: () => inventoryCall<Catalog>({ action: 'catalog' }),
  })
  const snapshot = useQuery({
    queryKey: ['inventory', 'snapshot', session.username, branch, historyPage, search, kind], enabled: Boolean(branch) && panel !== 'catalog', retry: false,
    queryFn: () => {
      if (!branch) throw new Error('Selecciona una sucursal activa.')
      return inventoryCall<Snapshot>({ action: 'snapshot', branchId: branch, historyPage, search: search || undefined, kind: kind || undefined })
    },
  })
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['inventory'] })
  if (panel !== 'catalog' && !branch) return <section><h1>{panel === 'stock' ? 'Inventario' : 'Movimientos'}</h1>
    <p className="intro">Selecciona una sucursal activa para consultar sus datos.</p></section>
  const query = panel === 'catalog' ? catalog : snapshot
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
    <Button type="submit">Buscar</Button>
  </form>
  if (query.isPending) return <>{filters}<p role="status">Cargando {panel === 'catalog' ? 'productos' : 'inventario'}…</p></>
  if (query.error) return <section>
    <h1>No se pudo cargar la vista</h1><p role="alert" className="access-error">{query.error.message}</p>
    <Button type="button" onClick={() => void query.refetch()}>Volver a intentar</Button>
  </section>
  if (panel === 'catalog' && catalog.data) return <CatalogPage catalog={catalog.data} refresh={refresh}
    canEdit={session.permissions.includes('inventory.catalog.manage')} />
  if (panel !== 'catalog' && snapshot.data) return <StockPage panel={panel} snapshot={snapshot.data} refresh={refresh}
    historyPage={historyPage} setHistoryPage={setHistoryPage} canMove={session.permissions.includes('inventory.movements.manage')}
    canConfirm={session.permissions.includes('inventory.cost.confirm')} filters={filters} />
  return null
}
