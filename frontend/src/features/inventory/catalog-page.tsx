import { useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Camera, Plus, Settings2, Shirt } from 'lucide-react'
import { Button } from '../../components/button'
import { DetailDialog } from '../../components/detail-dialog'
import { PageHeading } from '../../components/page-heading'
import { Pagination } from '../../components/pagination'
import { ViewState } from '../../components/view-state'
import type { ColumnDef } from '@tanstack/react-table'
import { requestAccess } from '../access/access-service'
import { InventoryForm, MoneyField } from './inventory-form'
import { InventoryTable } from './inventory-table'
import { field, inventoryCall, type Catalog, type Product, type Reason, type Reference, type Variant } from './inventory-service'

type Refresh = () => Promise<unknown>

function ProductImage({ id, name }: { id?: string; name?: string }) {
  const photo = useQuery({
    queryKey: ['inventory', 'photo', id], enabled: Boolean(id),
    queryFn: () => id ? requestAccess('inventoryPhotoRead', { photoId: id }) : null,
    retry: false, staleTime: 60000,
  })
  return <span className="product-thumbnail">{photo.data?.src
    ? <img src={photo.data.src} alt={name ?? ''} />
    : <Shirt aria-hidden="true" size={22} />}</span>
}

function ProductEditor({ product, catalog, refresh, saved }: {
  product?: Product; catalog: Catalog; refresh: Refresh; saved: (id: string) => void
}) {
  const [rows, setRows] = useState<{ key: string; variant?: Variant }[]>(() => product?.variants.map(variant => ({ key: variant.id, variant }))
    ?? [{ key: crypto.randomUUID(), variant: undefined }])
  const [photoStatus, setPhotoStatus] = useState('')
  const [photoBusy, setPhotoBusy] = useState(false)
  const savedId = useRef<string | undefined>(undefined)
  return <section className="inventory-card">
    <h2>{product ? 'Editar producto' : 'Nuevo producto'}</h2>
    <InventoryForm label="Guardar producto" done={async () => {
      await refresh()
      if (!product && savedId.current) saved(savedId.current)
    }} action={async data => {
      const result = await inventoryCall<{ id: string }>({
        action: 'product', id: product?.id, code: field(data, 'code'), name: field(data, 'name'),
        categoryId: field(data, 'category'), brandId: field(data, 'brand') || null,
        description: field(data, 'description'), salePrice: field(data, 'price'),
        variants: rows.map(({ key, variant }) => ({
          id: variant?.id, color: field(data, key + '-color'), size: field(data, key + '-size'),
          code: field(data, key + '-code'), salePrice: field(data, key + '-price') || undefined,
        })),
      })
      savedId.current = result.id
    }}>
      <div className="inventory-fields product-fields">
        <label>Código comercial<input name="code" defaultValue={product?.code} required maxLength={100} /></label>
        <label>Nombre<input name="name" defaultValue={product?.name} required maxLength={100} /></label>
        <label>Categoría<select name="category" defaultValue={product?.category.id ?? ''} required>
          <option value="">Selecciona una categoría</option>
          {catalog.categories.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
        </select></label>
        <label>Marca<select name="brand" defaultValue={product?.brand?.id ?? ''}>
          <option value="">Sin marca</option>
          {catalog.brands.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
        </select></label>
        <MoneyField label="Precio de venta" name="price" value={product?.salePrice} />
        <label>Descripción<textarea name="description" defaultValue={product?.description ?? ''} maxLength={600} /></label>
      </div>
      <h3>Variantes</h3>
      {rows.map(({ key, variant }, index) => <div className="inventory-fields variant-row" key={key}>
        <label>Color {index + 1}<input name={key + '-color'} defaultValue={variant?.color} required maxLength={100} /></label>
        <label>Talla {index + 1}<input name={key + '-size'} defaultValue={variant?.size} required maxLength={100} /></label>
        <label>Código de variante {index + 1}<input name={key + '-code'} defaultValue={variant?.code ?? ''} maxLength={100} /></label>
        <MoneyField label={`Precio de variante ${index + 1}`} name={key + '-price'} value={variant?.salePrice ?? undefined} optional />
        {!variant && rows.length > 1 && <button className="access-link" type="button"
          onClick={() => setRows(rows.filter(row => row.key !== key))}>Quitar variante {index + 1}</button>}
      </div>)}
      <button className="access-link" type="button" disabled={rows.length >= 150} onClick={() => {
        setRows([...rows, { key: crypto.randomUUID(), variant: undefined }])
      }}>Añadir variante</button>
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

function TaxonomyForm({ kind, items, refresh }: { kind: 'category' | 'brand'; items: Reference[]; refresh: Refresh }) {
  const [id, setId] = useState('')
  const name = kind === 'category' ? 'categoría' : 'marca'
  return <section className="inventory-card"><h2>{kind === 'category' ? 'Categorías' : 'Marcas'}</h2>
    <label>Seleccionar {name}<select value={id} onChange={event => setId(event.target.value)}>
      <option value="">Nueva {name}</option>{items.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
    </select></label>
    <InventoryForm key={id} label={`Guardar ${name}`} done={refresh} action={data =>
      inventoryCall({ action: 'taxonomy', kind, id: id || undefined, name: field(data, 'name') })}>
      <label>Nombre de {name}<input name="name" defaultValue={items.find(item => item.id === id)?.name} required maxLength={100} /></label>
    </InventoryForm>
  </section>
}

function ReasonForm({ reasons, refresh }: { reasons: Reason[]; refresh: Refresh }) {
  const [id, setId] = useState('')
  const reserved = ['sale', 'transfer-in', 'transfer-out', 'exchange-in', 'exchange-out', 'adjustment-in', 'adjustment-out', 'customer-return']
  const selected = reasons.find(item => item.id === id)
  return <section className="inventory-card"><h2>Motivos</h2>
    <label>Seleccionar motivo<select value={id} onChange={event => setId(event.target.value)}>
      <option value="">Nuevo motivo</option>{reasons.filter(reason => !reserved.includes(reason.id)).map(item =>
        <option key={item.id} value={item.id}>{item.name}</option>)}
    </select></label>
    <InventoryForm key={id} label="Guardar motivo" done={refresh} action={data => inventoryCall({
      action: 'reason', id: id || undefined, name: field(data, 'name'),
      isEntry: selected?.isEntry ?? field(data, 'direction') === 'in', active: data.get('active') === 'on',
    })}>
      <label>Nombre del motivo<input name="name" defaultValue={selected?.name} maxLength={100} required /></label>
      <label>Tipo<select name="direction" defaultValue={selected?.isEntry === false ? 'out' : 'in'} disabled={Boolean(selected)}>
        <option value="in">Entrada</option><option value="out">Salida no comercial</option>
      </select></label>
      <label className="inventory-check"><input name="active" type="checkbox" defaultChecked={selected?.active ?? true} /> Activo</label>
    </InventoryForm>
  </section>
}

export function CatalogPage({ catalog, canEdit, refresh }: { catalog: Catalog; canEdit: boolean; refresh: Refresh }) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const [viewing, setViewing] = useState<string | null>(null)
  const detailTrigger = useRef<HTMLButtonElement | null>(null)
  const [showSettings, setShowSettings] = useState(false)
  const products = catalog.products.filter(product =>
    (!category || product.category.id === category) && [product.name, product.code, product.brand?.name]
      .some(value => value?.toLowerCase().includes(search.trim().toLowerCase())))
  const product = catalog.products.find(item => item.id === selected)
  const detail = catalog.products.find(item => item.id === viewing)
  const columns = useMemo<ColumnDef<Product>[]>(() => [
    { accessorKey: 'name', header: 'Producto', cell: ({ row: { original: item } }) =>
      <div className="product-name"><ProductImage id={item.photos[0]?.id} />
        <span><strong>{item.name}</strong><small>{item.code}</small></span></div> },
    { id: 'category', accessorFn: item => item.category.name, header: 'Categoría' },
    { id: 'brand', accessorFn: item => item.brand?.name ?? '—', header: 'Marca' },
    { id: 'variants', accessorFn: item => item.variants.length, header: 'Variantes' },
    { accessorKey: 'salePrice', header: 'Precio', enableSorting: false },
    { id: 'actions', header: 'Acciones', cell: ({ row: { original: item } }) => <>
      <button className="access-link" type="button" aria-label={`Ver ${item.name}`}
        onClick={event => {
          detailTrigger.current = event.currentTarget
          setViewing(item.id)
          setSelected(null)
        }}>Ver</button>
      {canEdit && <button className="access-link" type="button" aria-label={`Editar ${item.name}`}
        onClick={() => { setViewing(null); setSelected(item.id) }}>Editar</button>}
    </> },
  ], [canEdit])
  return <>
    <PageHeading title="Productos" description="Consulta el catálogo, sus fotografías y variantes.">
      {canEdit && <>
        <Button tone="secondary" type="button" aria-expanded={showSettings}
          onClick={() => setShowSettings(!showSettings)}><Settings2 size={17} aria-hidden="true" /> Categorías, marcas y motivos</Button>
        <Button onClick={() => { setSelected('new'); setShowSettings(false) }}><Plus size={17} aria-hidden="true" /> Nuevo producto</Button>
      </>}
    </PageHeading>
    {showSettings && <div className="inventory-grid"><TaxonomyForm kind="category" items={catalog.categories} refresh={refresh} />
      <TaxonomyForm kind="brand" items={catalog.brands} refresh={refresh} /><ReasonForm reasons={catalog.reasons} refresh={refresh} /></div>}
    {canEdit && selected && <><button className="access-link" type="button" onClick={() => setSelected(null)}>Cerrar formulario</button>
      {catalog.categories.length ? <ProductEditor key={selected} product={product} catalog={catalog} refresh={refresh} saved={setSelected} />
        : <ViewState kind="empty">Crea una categoría antes de registrar el primer producto.</ViewState>}</>}
    <section className="inventory-card">
      <div className="inventory-filters">
        <label>Buscar producto<input type="search" value={search} onChange={event => { setSearch(event.target.value); setPage(0) }} /></label>
        <label>Categoría<select value={category} onChange={event => { setCategory(event.target.value); setPage(0) }}>
          <option value="">Todas</option>{catalog.categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
      </div>
      <InventoryTable data={products} columns={columns} page={page} pageSize={8} rowKey={item => item.id} label="Productos" />
      {!products.length && <ViewState kind="empty">No hay productos que coincidan con los filtros.</ViewState>}
      <Pagination page={page + 1} total={Math.max(1, Math.ceil(products.length / 8))}
        previous={page ? () => setPage(page - 1) : undefined}
        next={(page + 1) * 8 < products.length ? () => setPage(page + 1) : undefined} />
    </section>
    <DetailDialog open={Boolean(detail)} title={detail?.name ?? 'Detalle del producto'}
      closeLabel="Cerrar detalle" returnFocus={detailTrigger} onClose={() => setViewing(null)}>
      {detail && <div className="product-detail">
        <div className="photo-strip">{detail.photos.length
          ? detail.photos.map(photo => <ProductImage key={photo.id} id={photo.id} name={detail.name} />)
          : <ProductImage />}</div>
        <div>
          <p>{detail.description || detail.code}</p>
          <ul className="inventory-list">{detail.variants.map(variant => <li key={variant.id}>
            <span>{variant.color} / {variant.size}{variant.code ? ` · ${variant.code}` : ''}</span>
            <strong>{variant.salePrice ?? detail.salePrice}</strong>
          </li>)}</ul>
        </div>
      </div>}
    </DetailDialog>
  </>
}
