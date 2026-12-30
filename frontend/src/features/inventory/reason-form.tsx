import { useState } from 'react'
import { InventoryForm } from './inventory-form'
import { field, inventoryCall, type Reason } from './inventory-service'

export function ReasonForm({ reasons, refresh }: { reasons: Reason[]; refresh: () => Promise<unknown> }) {
  const [id, setId] = useState('')
  const reserved = ['sale', 'transfer-in', 'transfer-out', 'exchange-in', 'exchange-out', 'adjustment-in', 'adjustment-out', 'customer-return']
  const selected = reasons.find(item => item.id === id)
  return <section><h3>Catálogo de motivos</h3>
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

