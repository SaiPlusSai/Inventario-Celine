import { useQuery } from '@tanstack/react-query'
import { ImageOff } from 'lucide-react'
import { Button } from '../../components/button'
import { requestAccess } from '../access/access-service'
import type { Product } from './inventory-service'

function SheetPhoto({ id, name }: { id?: string; name: string }) {
  const photo = useQuery({
    queryKey: ['inventory', 'photo', id],
    queryFn: () => requestAccess('inventoryPhotoRead', { photoId: id! }),
    enabled: Boolean(id), retry: false, staleTime: 60000,
  })
  return <div className="sheet-photo">{photo.data?.src
    ? <img src={photo.data.src} alt={name} />
    : <span><ImageOff size={22} aria-hidden="true" />{photo.isFetching ? 'Cargando fotografía…' : 'Sin fotografía disponible'}</span>}</div>
}

export function formatSalePrice(value: string | null | undefined) {
  if (value == null) return 'Sin precio'
  const [whole, fraction = ''] = value.split('.')
  return `${whole}.${fraction.padEnd(2, '0')}`
}

export function ProductSheet({ product, onClose }: { product: Product; onClose: () => void }) {
  return <div className="product-sheet">
    <div className="sheet-meta"><span>{product.code}</span><span>{product.category.name}</span><span>{product.brand?.name ?? 'Sin marca'}</span></div>
    <section aria-labelledby="sheet-general">
      <h3 id="sheet-general">Información general</h3>
      <div className="sheet-overview">
        <SheetPhoto id={product.photos[0]?.id} name={product.name} />
        <dl><div><dt>Producto</dt><dd>{product.name}</dd></div>
          <div><dt>Código comercial</dt><dd>{product.code}</dd></div>
          <div><dt>Categoría</dt><dd>{product.category.name}</dd></div>
          <div><dt>Marca</dt><dd>{product.brand?.name ?? 'Sin marca'}</dd></div>
          <div className="sheet-description"><dt>Descripción</dt><dd>{product.description || 'Sin descripción'}</dd></div>
        </dl>
      </div>
    </section>
    <section aria-labelledby="sheet-variants">
      <h3 id="sheet-variants">Variantes y presentaciones</h3>
      <div className="sheet-table-wrap" tabIndex={0} aria-label="Variantes del producto">
        <table><thead><tr><th scope="col">Variante</th><th scope="col">Color</th><th scope="col">Talla</th>
          <th scope="col">Código</th><th scope="col">Precio de venta</th></tr></thead>
          <tbody>{product.variants.map((variant, index) => <tr key={variant.id}>
            <td>{index + 1}</td><td>{variant.color}</td><td>{variant.size}</td><td>{variant.code ?? '—'}</td>
            <td>{formatSalePrice(variant.salePrice ?? product.salePrice)}</td>
          </tr>)}</tbody></table>
      </div>
    </section>
    <section className="sheet-summary"><h3>Resumen</h3><p>{product.variants.length} variantes · {product.category.name} · {product.brand?.name ?? 'Sin marca'}</p></section>
    <footer className="sheet-footer"><Button tone="secondary" onClick={onClose}>Cerrar</Button>
      </footer>
  </div>
}
