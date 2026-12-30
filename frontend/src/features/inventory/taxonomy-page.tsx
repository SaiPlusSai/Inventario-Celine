import { useCallback, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Plus } from 'lucide-react'
import { Button } from '../../components/button'
import { DetailDialog } from '../../components/detail-dialog'
import { PageHeading } from '../../components/page-heading'
import { Pagination } from '../../components/pagination'
import { ViewState } from '../../components/view-state'
import { InventoryForm } from './inventory-form'
import { InventoryTable } from './inventory-table'
import { refreshCatalog } from './catalog-query'
import { field, inventoryCall } from './inventory-service'

type Kind = 'category' | 'brand'
type RecordItem = { id: string; name: string; _count: { products: number } }
type DialogState = { mode: 'create' | 'edit' | 'detail' | 'delete'; item?: RecordItem }
const rowKey = (item: RecordItem) => item.id

function DeleteConfirmation({ item, kind, done }: { item: RecordItem; kind: Kind; done: () => Promise<void> }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  return <div className="taxonomy-confirm">
    <p>¿Quieres eliminar «{item.name}»? Esta acción no se puede deshacer.</p>
    {error && <p role="alert" className="access-error">{error}</p>}
    <Button tone="danger" disabled={pending} onClick={async () => {
      if (pending) return
      setPending(true)
      setError('')
      try { await inventoryCall({ action: 'taxonomyDelete', kind, id: item.id }); await done() }
      catch (failure) { setError(failure instanceof Error ? failure.message : 'No se pudo eliminar el registro.') }
      finally { setPending(false) }
    }}>{pending ? 'Eliminando…' : 'Confirmar eliminación'}</Button>
  </div>
}

export function TaxonomyPage({ kind, username, canEdit }: { kind: Kind; username: string; canEdit: boolean }) {
  const category = kind === 'category'
  const title = category ? 'Categorías' : 'Marcas'
  const singular = category ? 'categoría' : 'marca'
  const client = useQueryClient()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [dialog, setDialog] = useState<DialogState>()
  const [message, setMessage] = useState('')
  const trigger = useRef<HTMLButtonElement | null>(null)
  const createButton = useRef<HTMLButtonElement | null>(null)
  const listing = useQuery({
    queryKey: ['inventory', 'taxonomyList', username, kind],
    queryFn: () => inventoryCall<RecordItem[]>({ action: 'taxonomyList', kind }),
    staleTime: 30_000, retry: false,
  })
  const detailId = dialog?.mode === 'detail' ? dialog.item?.id : undefined
  const detail = useQuery({
    queryKey: ['inventory', 'taxonomyDetail', username, kind, detailId],
    queryFn: () => inventoryCall<RecordItem>({ action: 'taxonomyDetail', kind, id: detailId! }),
    enabled: Boolean(detailId), retry: false,
  })
  const open = useCallback((button: HTMLButtonElement, state: DialogState) => {
    trigger.current = button
    setMessage('')
    setDialog(state)
  }, [])
  const columns = useMemo<ColumnDef<RecordItem>[]>(() => [
    { accessorKey: 'name', header: 'Nombre' },
    { id: 'products', accessorFn: item => item._count.products, header: 'Productos asociados' },
    { id: 'actions', header: 'Acciones', enableSorting: false, cell: ({ row }) => {
      const item = row.original
      return <>
        <button type="button" className="access-link" aria-label={`Ver ${singular} ${item.name}`}
          onClick={event => open(event.currentTarget, { mode: 'detail', item })}>Ver</button>
        {canEdit && <>
          <button type="button" className="access-link" aria-label={`Editar ${singular} ${item.name}`}
            onClick={event => open(event.currentTarget, { mode: 'edit', item })}>Editar</button>
          <span className="taxonomy-delete-action">
            <button type="button" className="access-link" aria-label={`Eliminar ${singular} ${item.name}`}
              disabled={item._count.products > 0} title={item._count.products ? 'Tiene productos asociados' : undefined}
              onClick={event => open(event.currentTarget, { mode: 'delete', item })}>Eliminar</button>
            {item._count.products > 0 && <small>En uso</small>}
          </span>
        </>}
      </>
    } },
  ], [canEdit, open, singular])
  const rows = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('es')
    return (listing.data ?? []).filter(item => item.name.toLocaleLowerCase('es').includes(term))
  }, [listing.data, search])
  const currentPage = Math.min(page, Math.max(0, Math.ceil(rows.length / 12) - 1))
  async function saved(text: string) {
    await refreshCatalog(client)
    if (dialog?.mode === 'delete') trigger.current = createButton.current
    setDialog(undefined)
    setMessage(text)
  }
  return <>
    <PageHeading title={title} description={category
      ? 'Consulta y administra las categorías del catálogo.' : 'Consulta y administra las marcas del catálogo.'}>
      {canEdit && <button type="button" className="button button-primary" ref={createButton}
        onClick={event => open(event.currentTarget, { mode: 'create' })}><Plus size={17} aria-hidden="true" /> Nueva {singular}</button>}
    </PageHeading>
    {message && <p role="status" className="access-success taxonomy-feedback">{message}</p>}
    <section className="inventory-card">
      <div className="inventory-filters"><label>Buscar {singular}<input type="search" maxLength={100} value={search}
        onChange={event => { setSearch(event.target.value); setPage(0) }} /></label></div>
      {listing.isPending ? <ViewState kind="loading">Cargando {title.toLowerCase()}…</ViewState>
        : listing.error ? <><ViewState kind="error">{listing.error.message}</ViewState>
          <Button onClick={() => void listing.refetch()}>Volver a intentar</Button></>
          : rows.length ? <>
            <InventoryTable data={rows} columns={columns} rowKey={rowKey} label={title} page={currentPage} pageSize={12} />
            <Pagination page={currentPage + 1} total={Math.ceil(rows.length / 12)}
              previous={currentPage ? () => setPage(currentPage - 1) : undefined}
              next={(currentPage + 1) * 12 < rows.length ? () => setPage(currentPage + 1) : undefined} />
          </> : <ViewState kind="empty">{search ? 'No hay registros que coincidan con la búsqueda.' : `No hay ${title.toLowerCase()} registradas.`}</ViewState>}
    </section>
    <DetailDialog open={Boolean(dialog)} title={dialog
      ? `${{ create: 'Crear', edit: 'Editar', detail: 'Detalle de', delete: 'Eliminar' }[dialog.mode]} ${singular}` : ''}
      closeLabel="Cerrar diálogo" returnFocus={trigger} onClose={() => setDialog(undefined)}>
      {dialog && (dialog.mode === 'create' || dialog.mode === 'edit') && <InventoryForm
        key={dialog.item?.id ?? 'new'} label={dialog.mode === 'create' ? `Crear ${singular}` : 'Guardar cambios'}
        action={data => inventoryCall({ action: 'taxonomy', kind, id: dialog.item?.id, name: field(data, 'name') })}
        done={() => saved('Cambios guardados.')}>
        <label>Nombre de {singular}<input name="name" defaultValue={dialog.item?.name} maxLength={100} required /></label>
      </InventoryForm>}
      {dialog?.mode === 'detail' && (detail.isPending ? <ViewState kind="loading">Cargando detalle…</ViewState>
        : detail.error ? <><ViewState kind="error">{detail.error.message}</ViewState>
          <Button onClick={() => void detail.refetch()}>Volver a intentar</Button></>
          : detail.data && <dl className="taxonomy-detail"><dt>Nombre</dt><dd>{detail.data.name}</dd>
            <dt>Productos asociados</dt><dd>{detail.data._count.products}</dd></dl>)}
      {dialog?.mode === 'delete' && dialog.item && <DeleteConfirmation item={dialog.item} kind={kind}
        done={() => saved('Registro eliminado.')} />}
    </DetailDialog>
  </>
}
