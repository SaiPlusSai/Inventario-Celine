import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { Button } from '../../components/button'
import { moneyPattern } from './inventory-service'

export function InventoryForm({ children, label, action, done, onCancel, onPendingChange, scrollContent }: {
  children: ReactNode; label: string; action: (data: FormData) => Promise<unknown>; done: () => Promise<unknown>
  onCancel?: () => void; onPendingChange?: (pending: boolean) => void; scrollContent?: boolean
}) {
  const [pending, setPending] = useState(false)
  const [feedback, setFeedback] = useState<{ error: boolean; text: string }>()
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const data = new FormData(event.currentTarget)
    setPending(true)
    onPendingChange?.(true)
    setFeedback(undefined)
    try {
      await action(data)
      await done()
      setFeedback({ error: false, text: 'Cambios guardados.' })
    } catch (error) {
      setFeedback({ error: true, text: error instanceof Error ? error.message : 'No se pudo guardar.' })
    } finally { setPending(false); onPendingChange?.(false) }
  }
  const fields = <fieldset disabled={pending}>{children}</fieldset>
  return <form className="inventory-form" onSubmit={submit}>
    {scrollContent ? <div className="inventory-form-scroll">{fields}</div> : fields}
    {feedback && <p role={feedback.error ? 'alert' : 'status'} className={feedback.error ? 'access-error' : 'access-success'}>{feedback.text}</p>}
    {onCancel ? <div className="inventory-form-actions">
      <Button type="button" tone="secondary" disabled={pending} onClick={onCancel}>Cancelar</Button>
      <Button type="submit" disabled={pending}>{pending ? 'Guardando…' : label}</Button>
    </div> : <Button type="submit" disabled={pending}>{pending ? 'Guardando…' : label}</Button>}
  </form>
}

export function FormField({ label, help, children }: {
  label: string; help: string; children: (props: { id: string; 'aria-describedby': string }) => ReactNode
}) {
  const id = useId()
  return <div className="product-field">
    <label htmlFor={id}>{label}</label>
    {children({ id, 'aria-describedby': id + '-help' })}
    <small id={id + '-help'}>{help}</small>
  </div>
}

export function MoneyField({ name, label, value, optional, help }: {
  name: string; label: string; value?: string; optional?: boolean; help?: string
}) {
  if (help) return <FormField label={label} help={help}>{props =>
    <input {...props} name={name} defaultValue={value} inputMode="decimal" pattern={moneyPattern}
      maxLength={24} required={!optional} title="Usa un punto y hasta dos decimales." />}</FormField>
  return <label>{label}<input name={name} defaultValue={value} inputMode="decimal" pattern={moneyPattern}
    maxLength={24} required={!optional} title="Usa un punto y hasta dos decimales." /></label>
}
