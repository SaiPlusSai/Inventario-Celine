import { useDeferredValue, useId, useMemo, useRef, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { Camera, Pencil, Plus, Search, Shirt, Trash2 } from 'lucide-react'
import { ProductSheet } from './product-sheet'
import { variantPriceSummary } from './catalog-presentation'
import { Button } from '../../components/button'
import { DetailDialog } from '../../components/detail-dialog'
import { PageHeading } from '../../components/page-heading'
import { Pagination } from '../../components/pagination'
import { ViewState } from '../../components/view-state'
import type { ColumnDef, SortingState } from '@tanstack/react-table'
import { requestAccess } from '../access/access-service'
import { FormField, InventoryForm, MoneyField } from './inventory-form'
import { InventoryTable } from './inventory-table'
import { catalogQuery, catalogSelection, updateCatalogSelection } from './catalog-query'
import { field, inventoryCall, type Catalog, type Product, type Variant } from './inventory-service'

type Refresh = () => Promise<unknown>

export function ProductImage({ id, name }: { id?: string; name?: string }) {
  const photo = useQuery({
    queryKey: ['inventory', 'photo', id], enabled: Boolean(id),
    queryFn: () => id ? requestAccess('inventoryPhotoRead', { photoId: id }) : null,
    retry: false, staleTime: 60000,
  })
  return <span className="product-thumbnail">{photo.data?.src
    ? <img src={photo.data.src} loading="lazy" decoding="async" alt={name ?? ''} />
    : <Shirt aria-hidden="true" size={22} />}</span>
}

function ProductEditor({ product, catalog, refresh, onCancel, onCreated, onPendingChange, onDirty }: {
  product?: Product; catalog: Catalog; refresh: Refresh; onCancel?: () => void
  onCreated?: () => void; onPendingChange?: (pending: boolean) => void; onDirty?: () => void
}) {
  const [rows, setRows] = useState<{ key: string; variant?: Variant }[]>(() => product?.variants.map(variant => ({ key: variant.id, variant }))
    ?? [{ key: crypto.randomUUID(), variant: undefined }])
  const [photoStatus, setPhotoStatus] = useState('')
  const [photoBusy, setPhotoBusy] = useState(false)
  const addVariant = useRef<HTMLButtonElement | null>(null)
  const sectionId = useId()
  return <section onChange={onDirty}
    className={onCancel ? 'product-editor-content product-editor-dialog' : 'product-editor-content inventory-card'}>
    {!onCancel && <h2>{product ? 'Editar producto' : 'Nuevo producto'}</h2>}
    <InventoryForm label="Guardar producto" onCancel={onCancel} onPendingChange={onPendingChange} scrollContent={Boolean(onCancel)} done={async () => {
      await refresh()
      onCreated?.()
    }} action={async data => {
      await inventoryCall<{ id: string }>({
        action: 'product', id: product?.id, code: field(data, 'code'), name: field(data, 'name'),
        categoryId: field(data, 'category'), brandId: field(data, 'brand') || null,
        description: field(data, 'description'),
        variants: rows.map(({ key, variant }) => ({
          id: variant?.id, color: field(data, key + '-color'), size: field(data, key + '-size'),
          code: field(data, key + '-code'), salePrice: field(data, key + '-price'),
        })),
      })
    }}>
      <section className="product-form-section" aria-labelledby={sectionId + '-general'}>
      <div className="product-section-heading"><h3 id={sectionId + '-general'}>Información general</h3>
        <p>Identifica la prenda en el catálogo.</p></div>
      <div className="inventory-fields product-fields">
        <FormField label="Código comercial" help="Referencia del producto, por ejemplo BL-005.">{props =>
          <input {...props} name="code" placeholder="BL-005" defaultValue={product?.code} required maxLength={100} />}</FormField>
        <FormField label="Nombre del producto" help="Nombre reconocible de la prenda.">{props =>
          <input {...props} name="name" placeholder="Blusa Ada" defaultValue={product?.name} required maxLength={100} />}</FormField>
        <FormField label="Categoría" help="Selecciona la categoría del catálogo.">{props =>
          <select {...props} name="category" defaultValue={product?.category.id ?? ''} required>
          <option value="">Selecciona una categoría</option>
          {catalog.categories.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
        </select>}</FormField>
        <FormField label="Marca" help="Selecciona una marca si corresponde.">{props =>
          <select {...props} name="brand" defaultValue={product?.brand?.id ?? ''}>
          <option value="">Sin marca</option>
          {catalog.brands.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
        </select>}</FormField>
        <div className="product-description-field"><FormField label="Descripción" help="Añade detalles de la prenda si lo necesitas.">{props =>
          <textarea {...props} name="description" placeholder="Material, corte o detalles" defaultValue={product?.description ?? ''} maxLength={600} />}</FormField></div>
      </div>
      </section>
      <section className="product-form-section" aria-labelledby={sectionId + '-variants'}>
      <div className="product-section-heading"><h3 id={sectionId + '-variants'}>Variantes y presentaciones</h3>
        <p>Las variantes representan las diferentes presentaciones de un mismo producto, por ejemplo, colores y tallas. Cada combinación permite identificar una presentación específica de la prenda.</p>
      </div>
      <div className="product-variant-list">
      {rows.map(({ key, variant }, index) => <article className="product-variant-card" key={key}>
        <header className="product-variant-heading"><h4>Variante {index + 1}</h4>
          {!variant && rows.length > 1 && <Button tone="quiet" type="button" aria-label={`Eliminar variante ${index + 1}`}
            onClick={() => { onDirty?.(); setRows(rows.filter(row => row.key !== key)); addVariant.current?.focus() }}>
            <Trash2 size={16} aria-hidden="true" /> Eliminar variante
          </Button>}
        </header>
        <div className="inventory-fields product-variant-fields">
          <FormField label="Color" help="Por ejemplo, rosa.">{props =>
            <input {...props} name={key + '-color'} placeholder="Rosa" defaultValue={variant?.color} required maxLength={100} />}</FormField>
          <FormField label="Talla" help="Por ejemplo, M.">{props =>
            <input {...props} name={key + '-size'} placeholder="M" defaultValue={variant?.size} required maxLength={100} />}</FormField>
          <FormField label="Código de variante" help="Código específico, si existe.">{props =>
            <input {...props} name={key + '-code'} placeholder="BL-005-R-M" defaultValue={variant?.code ?? ''} maxLength={100} />}</FormField>
          <MoneyField label="Precio de venta" name={key + '-price'} value={variant?.salePrice ?? undefined}
            help="Precio de venta de esta variante. Hasta dos decimales." />
        </div>
      </article>)}
      </div>
      <Button ref={addVariant} tone="secondary" type="button" disabled={rows.length >= 150} onClick={() => {
        onDirty?.()
        setRows([...rows, { key: crypto.randomUUID(), variant: undefined }])
      }}><Plus size={16} aria-hidden="true" /> Añadir variante</Button>
      </section>
    </InventoryForm>
    {product && <div className="photo-section">
      <h3>Fotografías locales</h3>
      <div className="photo-strip">{product.photos.map(photo => <ProductImage key={photo.id} id={photo.id} />)}</div>
      <Button tone="secondary" type="button" disabled={photoBusy} onClick={async () => {
        setPhotoBusy(true)
        setPhotoStatus('')
        try {
          const result = await requestAccess('inventoryPhotoAdd', { productId: product.id })
          if (result.saved) { await refresh(); setPhotoStatus('Fotografía guardada.') }
        } catch (error) { setPhotoStatus(error instanceof Error ? error.message : 'No se pudo guardar la foto.') }
        finally { setPhotoBusy(false) }
      }}><Camera size={17} aria-hidden="true" /> {photoBusy ? 'Cargando…' : 'Añadir fotografía'}</Button>
      {photoStatus && <p role="status">{photoStatus}</p>}
    </div>}
  </section>
}

export function CatalogPage({ username, canEdit, refresh }: { username: string; canEdit: boolean; refresh: Refresh }) {
  const [search, setSearch] = useState('')
  const [params, setParams] = useSearchParams()
  const { category, brand } = catalogSelection(params)
  const rawPage = Number(params.get('pagina') ?? 0)
  const page = Number.isInteger(rawPage) && rawPage >= 0 && rawPage <= 100000 ? rawPage : 0
  function setPage(next: number) {
    const updated = new URLSearchParams(params)
    if (next) updated.set('pagina', String(next))
    else updated.delete('pagina')
    setParams(updated, { replace: true })
  }
  const [selected, setSelected] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [creatingBusy, setCreatingBusy] = useState(false)
  const createTrigger = useRef<HTMLButtonElement | null>(null)
  const [viewing, setViewing] = useState<string | null>(null)
  const detailTrigger = useRef<HTMLElement | null>(null)
  const dirty = useRef(false)
  const [editingBusy, setEditingBusy] = useState(false)
  const [sorting, setSorting] = useState<SortingState>([])
  const term = useDeferredValue(search.trim())
  const sort = sorting[0]?.id as 'name' | 'category' | 'brand' | 'variants' | undefined
  const listing = useQuery({
    ...catalogQuery(username, { page, search: term, category, brand, sort, descending: sorting[0]?.desc }),
    placeholderData: keepPreviousData,
  })
  const editor = useQuery({
    queryKey: ['inventory', 'product', username, selected],
    queryFn: () => inventoryCall<Product>({ action: 'productDetail', id: selected! }),
    enabled: Boolean(selected), retry: false,
    placeholderData: () => listing.data?.products.find(item => item.id === selected),
  })
  const product = editor.data
  const catalog = listing.data
  const detailQuery = useQuery({
    queryKey: ['inventory', 'product', username, viewing],
    queryFn: () => inventoryCall<Product>({ action: 'productDetail', id: viewing! }),
    enabled: Boolean(viewing), retry: false,
    placeholderData: () => catalog?.products.find(item => item.id === viewing),
  })
  const detail = detailQuery.data
  const columns = useMemo<ColumnDef<Product>[]>(() => [
    { accessorKey: 'name', header: 'Producto', cell: ({ row: { original: item } }) =>
      <div className="product-name"><ProductImage id={item.photos[0]?.id} />
        <span><strong>{item.name}</strong><small>{item.code}</small></span></div> },
    { id: 'category', accessorFn: item => item.category.name, header: 'Categoría' },
    { id: 'brand', accessorFn: item => item.brand?.name ?? '—', header: 'Marca' },
    { id: 'variants', accessorFn: item => item.variants.length, header: 'Variantes', cell: ({ row: { original } }) =>
      <div className="catalog-variant-summary"><strong>{original.variants.length} {original.variants.length === 1 ? 'variante' : 'variantes'}</strong>
        {original.variants.length === 1 && <small>{original.variants[0].color} / {original.variants[0].size}</small>}
      </div> },
    { id: 'price', header: 'Precio de venta', enableSorting: false, cell: ({ row: { original } }) =>
      <strong className="catalog-price">{variantPriceSummary(original.variants)}</strong> },
  ], [])
  if (!catalog) return <><PageHeading title="Productos" />
    <ViewState kind={listing.error ? 'error' : 'loading'}>{listing.error?.message ?? 'Cargando productos…'}</ViewState>
    {listing.error && <Button onClick={() => void listing.refetch()}>Volver a intentar</Button>}
  </>
  const { products, total } = catalog
  return <>
    <div className="catalog-main">
    <PageHeading title="Productos" description="Consulta el catálogo, sus fotografías y variantes.">
      {canEdit && <button type="button" className="button button-primary" ref={createTrigger}
        onClick={() => setCreating(true)}><Plus size={17} aria-hidden="true" /> Nuevo producto</button>}
    </PageHeading>
    <section className="catalog-surface" aria-label="Catálogo de productos">
      <div className="inventory-filters catalog-filters">
        <label>Buscar producto<span className="catalog-search"><Search size={17} aria-hidden="true" /><input type="search" placeholder="Nombre o código" maxLength={100} value={search} onChange={event => { setSearch(event.target.value); setPage(0) }} /></span></label>
        <label>Categoría<select aria-label="Categoría" value={category} onChange={event => setParams(updateCatalogSelection(params, 'categoria', event.target.value))}>
          <option value="">Todas las categorías</option>
          {catalog.categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        <label>Marca<select aria-label="Marca" value={brand} onChange={event => setParams(updateCatalogSelection(params, 'marca', event.target.value))}>
          <option value="">Todas las marcas</option>
          {catalog.brands.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        <Button tone="secondary" type="button" onClick={() => {
          setSearch('')
          const next = new URLSearchParams(params)
          next.delete('categoria'); next.delete('marca'); next.delete('pagina')
          setParams(next)
        }}>Limpiar filtros</Button>
      </div>
      {listing.isPlaceholderData && <p role="status">Actualizando productos…</p>}
      <InventoryTable data={products} columns={columns} rowKey={item => item.id} label="Productos"
        columnWidths={['30%', '17%', '15%', '18%', '20%']}
        onRowSelect={(item, element) => { detailTrigger.current = element; setViewing(item.id) }}
        serverSort={{ state: sorting, change: update => { setSorting(update); setPage(0) } }} />
      {!products.length && <ViewState kind="empty">No hay productos que coincidan con los filtros.</ViewState>}
      <Pagination page={page + 1} total={Math.max(1, Math.ceil(total / 8))}
        previous={page ? () => setPage(page - 1) : undefined}
        next={(page + 1) * 8 < total ? () => setPage(page + 1) : undefined} />
    </section>
    </div>
    <DetailDialog open={canEdit && creating} title="Nuevo producto" className="product-create-dialog"
      closeLabel="Cerrar creación de producto" returnFocus={createTrigger} closeDisabled={creatingBusy}
      onClose={() => { if (!creatingBusy) setCreating(false) }}>
      {catalog.categories.length ? <ProductEditor catalog={catalog} refresh={refresh} onCreated={() => setCreating(false)}
        onCancel={() => setCreating(false)} onPendingChange={setCreatingBusy} />
        : <><ViewState kind="empty">Crea una categoría antes de registrar el primer producto.</ViewState>
          <Button tone="secondary" onClick={() => setCreating(false)}>Cancelar</Button></>}
    </DetailDialog>
    <DetailDialog open={Boolean(viewing)} title={selected ? 'Editar producto' : detail?.name ?? 'Ficha del producto'}
      headerActions={!selected && canEdit && detail ? <Button onClick={() => { dirty.current = false; setSelected(detail.id) }}>
        <Pencil size={16} aria-hidden="true" /> Editar producto</Button> : undefined}
      className={selected ? 'product-create-dialog' : 'product-sheet-dialog'} closeLabel={selected ? 'Cerrar edición' : 'Cerrar detalle'}
      returnFocus={detailTrigger} closeDisabled={editingBusy} onClose={() => {
        if (selected) {
          if (!editingBusy && (!dirty.current || window.confirm('¿Descartar los cambios sin guardar?'))) setSelected(null)
        } else setViewing(null)
      }}>
      {selected ? editor.error ? <ViewState kind="error">{editor.error.message}</ViewState>
        : !product ? <ViewState kind="loading">Cargando producto…</ViewState>
          : <ProductEditor key={selected} product={product} catalog={catalog} refresh={async () => {
            await refresh(); await detailQuery.refetch()
          }} onDirty={() => { dirty.current = true }} onPendingChange={setEditingBusy}
          onCancel={() => { if (!dirty.current || window.confirm('¿Descartar los cambios sin guardar?')) setSelected(null) }}
          onCreated={() => { dirty.current = false; setSelected(null) }} />
        : detail ? <ProductSheet product={detail} onClose={() => setViewing(null)} />
          : <ViewState kind={detailQuery.error ? 'error' : 'loading'}>{detailQuery.error?.message ?? 'Cargando ficha…'}</ViewState>}
    </DetailDialog>
  </>
}
