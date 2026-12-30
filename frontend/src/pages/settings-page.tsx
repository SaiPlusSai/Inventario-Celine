import { Activity, RotateCw } from 'lucide-react'
import { Button } from '../components/button'
import { PageHeading } from '../components/page-heading'
import { useServiceStatus } from '../features/service-status/use-service-status'

export function SettingsPage() {
  const service = useServiceStatus()
  const state = service.isFetching ? 'loading' : service.isError ? 'error' : 'ready'
  const labels = {
    loading: 'Comprobando conexión…',
    error: 'Servicio local no disponible',
    ready: 'Servicio local disponible',
  }

  return <>
    <PageHeading title="Configuración" description="Consulta el estado y las opciones del sistema." />
    <div className="settings-sections">
      <section className="status-card" aria-labelledby="status-title">
        <div className="status-icon"><Activity aria-hidden="true" size={23} /></div>
        <div className="status-copy">
          <h2 id="status-title">Estado del sistema</h2>
          <div role="status" className={`status ${state}`}>
            <span aria-hidden="true" />{labels[state]}
          </div>
          {state === 'error' && <p>{service.error?.message}</p>}
        </div>
        <Button tone="secondary" type="button" onClick={() => void service.refetch()} disabled={service.isFetching}>
          <RotateCw size={16} aria-hidden="true" /> Verificar conexión
        </Button>
      </section>
    </div>
  </>
}
