import { useState, type FormEvent, type ReactNode } from 'react'
import { Button } from '../../components/button'
import { moneyPattern } from './inventory-service'

export function InventoryForm({ children, label, action, done }: {
  children: ReactNode; label: string; action: (data: FormData) => Promise<unknown>; done: () => Promise<unknown>
}) {
  const [pending, setPending] = useState(false)
  const [feedback, setFeedback] = useState<{ error: boolean; text: string }>()
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const data = new FormData(event.currentTarget)
    setPending(true)
    setFeedback(undefined)
    try {
      await action(data)
      await done()
      setFeedback({ error: false, text: 'Cambios guardados.' })
    } catch (error) {
      setFeedback({ error: true, text: error instanceof Error ? error.message : 'No se pudo guardar.' })
    } finally { setPending(false) }
  }
  return <form className="inventory-form" onSubmit={submit}>
    <fieldset disabled={pending}>{children}</fieldset>
    {feedback && <p role={feedback.error ? 'alert' : 'status'} className={feedback.error ? 'access-error' : 'access-success'}>{feedback.text}</p>}
    <Button type="submit" disabled={pending}>{pending ? 'Guardando…' : label}</Button>
  </form>
}

export function MoneyField({ name, label, value, optional }: { name: string; label: string; value?: string; optional?: boolean }) {
  return <label>{label}<input name={name} defaultValue={value} inputMode="decimal" pattern={moneyPattern}
    maxLength={24} required={!optional} title="Usa un punto y hasta dos decimales." /></label>
}
