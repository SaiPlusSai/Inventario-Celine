import { useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ListFilter } from 'lucide-react'
import { Button } from '../../components/button'
import { DetailDialog } from '../../components/detail-dialog'
import { ViewState } from '../../components/view-state'
import { inventoryCall, type Reason } from './inventory-service'
import { ReasonForm } from './reason-form'

export function ReasonManager({ username, refresh }: { username: string; refresh: () => Promise<unknown> }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement | null>(null)
  const reasons = useQuery({
    queryKey: ['inventory', 'reasonsList', username],
    queryFn: () => inventoryCall<Reason[]>({ action: 'reasonsList' }),
    enabled: open, retry: false,
  })
  return <>
    <button type="button" className="button button-secondary" ref={trigger} onClick={() => setOpen(true)}>
      <ListFilter size={16} aria-hidden="true" /> Administrar motivos
    </button>
    <DetailDialog open={open} title="Motivos de movimientos" closeLabel="Cerrar motivos"
      returnFocus={trigger} onClose={() => setOpen(false)}>
      {reasons.isPending ? <ViewState kind="loading">Cargando motivos…</ViewState>
        : reasons.error ? <><ViewState kind="error">{reasons.error.message}</ViewState>
          <Button onClick={() => void reasons.refetch()}>Volver a intentar</Button></>
          : <ReasonForm reasons={reasons.data} refresh={refresh} />}
    </DetailDialog>
  </>
}
