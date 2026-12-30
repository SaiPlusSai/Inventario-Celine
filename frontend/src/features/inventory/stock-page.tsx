import { useMemo, useRef, useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowDownToLine, ArrowUpFromLine } from 'lucide-react'
import type { ColumnDef, OnChangeFn, SortingState } from '@tanstack/react-table'
import { Button } from '../../components/button'
import { DetailDialog } from '../../components/detail-dialog'
import { PageHeading } from '../../components/page-heading'
import { Pagination } from '../../components/pagination'
import { ViewState } from '../../components/view-state'
import { InventoryForm, MoneyField } from './inventory-form'
import { InventoryTable } from './inventory-table'
import { ReasonManager } from './reason-manager'
import { field, formatDate, inventoryCall, stockLabel, type Snapshot, type Stock } from './inventory-service'
import type { InventoryInput } from '@seline/desktop/contract'

type Mode = 'entry' | 'issue' | 'sale' | 'send' | 'receive' | 'exchange' | 'return' | 'unknownReturn'
const actionLabels: Record<Mode, string> = {
  entry: 'Aumentar stock', issue: 'Reducir stock', sale: 'Registrar venta', send: 'Enviar traslado',
  receive: 'Recibir traslado', exchange: 'Registrar intercambio', return: 'Devolución con venta identificada',
  unknownReturn: 'Devolución con costo desconocido',
}
const dedicated = ['sale', 'transfer-in', 'transfer-out', 'exchange-in', 'exchange-out', 'customer-return']

function StockOptions({ stocks }: { stocks: Stock[] }) {
  return <><option value="">Selecciona una variante</option>{stocks.map(stock =>
    <option value={stock.id} key={stock.id}>{stockLabel(stock)}</option>)}</>
}

function MovementForm({ snapshot, mode, initialStock, shipment, refresh, close }: {
  snapshot: Snapshot; mode: Mode; initialStock?: number; shipment?: number; refresh: () => Promise<unknown>; close: () => void
}) {
  const [stockId, setStockId] = useState(initialStock ?? 0)
  const [quantity, setQuantity] = useState('')
  const incoming = snapshot.pending.filter(item => item.direction === 'incoming')
  const [original, setOriginal] = useState(shipment ?? 0)
  const chosenShipment = incoming.find(item => item.id === original)
  const stock = mode === 'receive' ? snapshot.stocks.find(item => item.variantId === chosenShipment?.variantId)
    : snapshot.stocks.find(item => item.id === stockId)
  const isIncrease = mode === 'entry' || mode === 'receive' || mode === 'return'
  const needsPreview = mode !== 'unknownReturn' && mode !== 'exchange'
  const maxQuantity = mode === 'receive' ? chosenShipment?.quantity
    : ['issue', 'sale', 'send', 'exchange'].includes(mode) ? stock?.quantity : undefined
  const difference = quantity && stock && Number.isInteger(Number(quantity))
    ? stock.quantity + (isIncrease ? Number(quantity) : -Number(quantity)) : undefined
  const reasons = snapshot.reasons.filter(reason => reason.isEntry === (mode === 'entry') && !dedicated.includes(reason.id))
  return <section className="inventory-card">
    <div className="panel-heading"><h2>{actionLabels[mode]}</h2>
      <Button type="button" tone="quiet" onClick={close}>Cerrar operación</Button>
    </div>
    <InventoryForm label="Confirmar movimiento" done={async () => {
      await refresh()
      setQuantity('')
    }} action={async data => {
      if (!stock) throw new Error('Selecciona la variante o el envío correspondiente.')
      const base = { stockId: stock.id, quantity: Number(field(data, 'quantity')), notes: field(data, 'notes') || undefined }
      let payload: InventoryInput
      switch (mode) {
        case 'entry': payload = { ...base, action: mode, reasonId: field(data, 'reasonId'), unitCost: field(data, 'unitCost') }; break
        case 'issue': payload = { ...base, action: mode, reasonId: field(data, 'reasonId') }; break
        case 'sale': payload = { ...base, action: mode, salePrice: field(data, 'salePrice') }; break
        case 'exchange': payload = { ...base, action: mode, incomingStockId: Number(field(data, 'incomingStockId')),
          incomingQuantity: Number(field(data, 'incomingQuantity')), unitCost: field(data, 'unitCost') }; break
        case 'send': payload = { ...base, action: mode }; break
        case 'receive': payload = { ...base, action: mode, originalId: original }; break
        case 'return': payload = { ...base, action: mode, originalId: Number(field(data, 'originalId')) }; break
        case 'unknownReturn': payload = { ...base, action: mode, description: field(data, 'description') }; break
      }
      return inventoryCall(payload)
    }}>
      <div className="inventory-fields">
        {mode === 'receive' ? <label>Envío pendiente<select required value={original || ''}
          onChange={event => setOriginal(Number(event.target.value))}>
          <option value="">Selecciona un envío</option>{incoming.map(item => <option key={item.id} value={item.id}>
            #{item.id} · {item.product} · {item.color} / {item.size} · {item.quantity} pendientes</option>)}
        </select></label> : <label>{mode === 'exchange' ? 'Variante entregada' : 'Variante'}
          <select value={stockId || ''} required onChange={event => setStockId(Number(event.target.value))}>
            <StockOptions stocks={snapshot.stocks} />
          </select></label>}
        <label>{mode === 'exchange' ? 'Cantidad entregada' : 'Cantidad'}<input name="quantity" type="number" min={1}
          max={maxQuantity} step={1} required
          value={quantity} onChange={event => setQuantity(event.target.value)} /></label>
        {(mode === 'entry' || mode === 'issue') && <label>Motivo<select name="reasonId" required defaultValue="">
          <option value="">Selecciona un motivo</option>{reasons.map(reason => <option key={reason.id} value={reason.id}>{reason.name}</option>)}
        </select></label>}
        {(mode === 'entry' || mode === 'exchange') && <MoneyField name="unitCost" label="Costo de adquisición por unidad" />}
        {mode === 'sale' && <MoneyField name="salePrice" label="Precio de venta por unidad"
          value={stock?.variant.salePrice ?? stock?.variant.product.salePrice ?? undefined} key={stockId} />}
        {mode === 'return' && <label>Número de venta<input name="originalId" type="number" min={1} step={1} required /></label>}
        {mode === 'exchange' && <>
          <label>Variante recibida<select name="incomingStockId" defaultValue="" required><StockOptions stocks={snapshot.stocks} /></select></label>
          <label>Cantidad recibida<input type="number" name="incomingQuantity" min={1} step={1} required /></label>
        </>}
        {mode === 'unknownReturn' ? <label>Descripción de la incidencia<textarea name="description" required maxLength={600} /></label>
          : <label>Observaciones<textarea name="notes" maxLength={600} /></label>}
      </div>
      {stock && <p className="inventory-preview">
        Stock actual: <strong>{stock.quantity}</strong>
        {needsPreview && difference !== undefined && difference >= 0 && <> · Stock resultante: <strong>{difference}</strong></>}
      </p>}
      {maxQuantity !== undefined && Number(quantity) > maxQuantity &&
        <p className="access-error" role="status">La cantidad supera el saldo disponible para esta operación.</p>}
    </InventoryForm>
  </section>
}

export const movementTitles: Record<string, string> = {
  ENTRY: 'Entrada', ISSUE: 'Salida', SALE: 'Venta', TRANSFER_OUT: 'Envío', TRANSFER_IN: 'Recepción',
  EXCHANGE_OUT: 'Entrega de intercambio', EXCHANGE_IN: 'Recepción de intercambio',
  RETURN: 'Devolución', REVERSAL_IN: 'Reversión de salida', REVERSAL_OUT: 'Reversión de entrada',
}

export function StockPage({ snapshot, panel, canMove, canConfirm, canManageReasons, refresh, historyPage, setHistoryPage, filters,
  branchId, username, stockFilter, stockPage, setStockPage, serverSort, updating }: {
  snapshot: Snapshot; panel: 'stock' | 'history'; canMove: boolean; canConfirm: boolean; canManageReasons: boolean; refresh: () => Promise<unknown>
  historyPage: number; setHistoryPage: (page: number) => void; filters?: ReactNode
  branchId: string; username: string; stockFilter: ReactNode; stockPage: number; setStockPage: (page: number) => void
  serverSort: { state: SortingState; change: OnChangeFn<SortingState> }; updating: boolean
}) {
  const [mode, setMode] = useState<Mode>('entry')
  const [movementForm, setMovementForm] = useState<{ mode: Mode; stockId?: number; shipment?: number }>()
  const options = useQuery({
    queryKey: ['inventory', 'stockOptions', username, branchId],
    queryFn: () => inventoryCall<Stock[]>({ action: 'stockOptions', branchId }),
    enabled: Boolean(movementForm), staleTime: 10_000, retry: false,
  })
  const [correction, setCorrection] = useState<number>()
  const [detail, setDetail] = useState<number>()
  const detailTrigger = useRef<HTMLButtonElement | null>(null)
  const shown = snapshot.history.find(move => move.id === detail)
  const stockColumns = useMemo<ColumnDef<Stock>[]>(() => [
    { id: 'product', accessorFn: stock => stock.variant.product.name, header: 'Producto', cell: ({ row }) => <>
      <strong>{row.original.variant.product.name}</strong><small>{row.original.variant.product.code}</small>
    </> },
    { id: 'color', accessorFn: stock => stock.variant.color, header: 'Color' },
    { id: 'size', accessorFn: stock => stock.variant.size, header: 'Talla' },
    { accessorKey: 'quantity', header: 'Stock', cell: ({ row }) =>
      <span className="stock-value" data-empty={row.original.quantity === 0}>{row.original.quantity}</span> },
    ...(canMove ? [{ id: 'actions', header: 'Acciones', enableSorting: false, cell: ({ row: { original: stock } }) =>
    <button type="button" className="access-link" aria-label={`Mover stock de ${stockLabel(stock)}`}
      onClick={() => setMovementForm({ mode, stockId: stock.id })}>{actionLabels[mode]}</button> } satisfies ColumnDef<Stock>] : []),
  ], [canMove, mode])
  return <>
    <PageHeading title={panel === 'stock' ? 'Inventario' : 'Movimientos'}
      description={panel === 'stock' ? 'Consulta las existencias por variante en la sucursal activa.' : 'Revisa el historial de entradas, salidas y traslados de la sucursal.'}>
      {panel === 'stock' && canManageReasons && <ReasonManager username={username} refresh={refresh} />}
      {panel === 'stock' && canMove && <>
        <Button onClick={() => setMovementForm({ mode: 'entry' })}><ArrowDownToLine size={16} aria-hidden="true" /> Aumentar stock</Button>
        <Button tone="secondary" onClick={() => setMovementForm({ mode: 'issue' })}><ArrowUpFromLine size={16} aria-hidden="true" /> Reducir stock</Button>
      </>}
    </PageHeading>
    {filters}
    {updating && <p role="status">Actualizando resultados…</p>}
    {panel === 'stock' && <>
      {movementForm && (options.error ? <ViewState kind="error">{options.error.message}</ViewState>
        : options.data ? <MovementForm key={`${movementForm.mode}:${movementForm.stockId}:${movementForm.shipment}`}
          snapshot={{ ...snapshot, stocks: options.data }} mode={movementForm.mode} initialStock={movementForm.stockId}
          shipment={movementForm.shipment} refresh={refresh} close={() => setMovementForm(undefined)} />
          : <ViewState kind="loading">Cargando variantes…</ViewState>)}
      <section className="inventory-card">
        <div className="inventory-filters">
          {stockFilter}
          {canMove && <>
            <label>Operación<select value={mode} onChange={event => setMode(event.target.value as Mode)}>
              {Object.entries(actionLabels).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
            </select></label><Button tone="secondary" onClick={() => setMovementForm({ mode })}>Abrir operación</Button>
          </>}
        </div>
        <InventoryTable data={snapshot.stocks} columns={stockColumns} rowKey={stock => String(stock.id)} label="Existencias" serverSort={serverSort} />
        {!snapshot.stocks.length && <ViewState kind="empty">No hay variantes para mostrar.</ViewState>}
        <Pagination page={stockPage + 1} total={Math.max(1, Math.ceil(snapshot.stockTotal / 12))}
          previous={stockPage ? () => setStockPage(stockPage - 1) : undefined}
          next={(stockPage + 1) * 12 < snapshot.stockTotal ? () => setStockPage(stockPage + 1) : undefined} />
      </section>
      {snapshot.pending.length > 0 && <section className="inventory-card">
        <h2>Traslados pendientes</h2>
        <ul className="inventory-list">{snapshot.pending.map(item => <li key={item.id}>
          <span><strong>#{item.id} · {item.product} · {item.color} / {item.size}</strong><small>
            {item.direction === 'incoming' ? 'Por recibir' : 'Enviado'} · {item.quantity} pendientes · {formatDate(item.date)}
          </small></span>
          {canMove && item.direction === 'incoming' && <Button onClick={() => setMovementForm({ mode: 'receive', shipment: item.id })}>Recibir</Button>}
        </li>)}</ul>
      </section>}
      {snapshot.incidents.length > 0 && <section className="inventory-card">
        <h2>Devoluciones pendientes de costo</h2>
        {snapshot.incidents.map(incident => <div className="incident-row" key={incident.id}>
          <h3>#{incident.id} · {stockLabel(incident.stock)}</h3>
          <p>{incident.quantity} unidades · {incident.description}</p>
          {canConfirm && <InventoryForm label="Confirmar costo" done={refresh} action={data => inventoryCall({
            action: 'confirmCost', incidentId: incident.id, unitCost: field(data, 'unitCost'), reason: field(data, 'reason'),
          })}><div className="inventory-fields">
            <MoneyField name="unitCost" label="Costo confirmado por unidad" />
            <label>Motivo de confirmación<input name="reason" maxLength={600} required /></label>
          </div></InventoryForm>}
        </div>)}
      </section>}
    </>}
    {panel === 'history' && <section className="inventory-card">
      <div className="access-table-wrap"><table className="inventory-table" aria-label="Historial de movimientos">
        <thead><tr><th scope="col">Movimiento</th><th scope="col">Variante</th><th scope="col">Motivo</th>
          <th scope="col" className="number-cell">Cantidad</th><th scope="col">Saldo</th><th scope="col">Fecha</th><th scope="col">Acciones</th></tr></thead>
        <tbody>{snapshot.history.map(move => <tr key={move.id}>
          <td><strong>#{move.id}</strong><small>{movementTitles[move.kind] ?? move.kind}</small></td>
          <td>{stockLabel(move.stock)}</td><td>{move.reason.name}</td><td className="number-cell">{move.quantity}</td><td>{move.before} → {move.after}</td>
          <td>{formatDate(move.occurredAt)}</td><td><button type="button" className="access-link"
            aria-label={`Detalle del movimiento ${move.id}`} onClick={event => {
              detailTrigger.current = event.currentTarget
              setDetail(move.id)
              setCorrection(undefined)
            }}>Detalle</button></td>
        </tr>)}</tbody>
      </table></div>
      {!snapshot.history.length && <ViewState kind="empty">No hay movimientos que coincidan con la consulta de esta sucursal.</ViewState>}
      <Pagination page={historyPage + 1}
        previous={historyPage ? () => setHistoryPage(historyPage - 1) : undefined}
        next={snapshot.hasNext ? () => setHistoryPage(historyPage + 1) : undefined} />
    </section>}
    {panel === 'history' && <DetailDialog open={Boolean(shown)} title={shown ? `Movimiento #${shown.id}` : 'Detalle del movimiento'}
      closeLabel="Cerrar movimiento" returnFocus={detailTrigger} onClose={() => { setDetail(undefined); setCorrection(undefined) }}>
      {shown && <><p>{stockLabel(shown.stock)} · {shown.operator.username ?? 'Operador sin nombre'}</p>
      {shown.notes && <p>{shown.notes}</p>}
      {shown.salePrice !== null && <p>Precio aplicado por unidad: {shown.salePrice}</p>}
      {(shown.originalId || shown.related.length > 0) && <p>Movimientos vinculados: {[
        ...(shown.originalId ? [shown.originalId] : []), ...shown.related.map(move => move.id),
      ].map(id => '#' + id).join(', ')}</p>}
      {(shown.layers.length > 0 || shown.allocations.length > 0) && <ul className="inventory-list">
        {[...shown.layers.map(layer => ({ quantity: layer.quantity, layer })), ...shown.allocations].map(({ quantity, layer }, i) =>
          <li key={i}>{quantity} unidades a {layer.unitCost} · Ingreso #{layer.originSequence} · {formatDate(layer.receivedAt)}</li>)}
      </ul>}
      {canMove && ['ENTRY', 'ISSUE', 'SALE', 'RETURN', 'TRANSFER_OUT', 'EXCHANGE_OUT'].includes(shown.kind)
        && !shown.related.some(move => move.kind.startsWith('REVERSAL')) && <Button type="button" tone="danger"
        onClick={() => setCorrection(shown.id)}>Revertir movimiento</Button>}
      {correction === shown.id && <InventoryForm label="Confirmar reversión" done={refresh} action={data =>
        inventoryCall({ action: 'reverse', originalId: shown.id, notes: field(data, 'notes') })}>
        <label>Motivo de reversión<textarea name="notes" maxLength={600} required /></label>
      </InventoryForm>}
      </>}
    </DetailDialog>}
  </>
}
