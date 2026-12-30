import { Monitor } from 'lucide-react'
import { PageHeading } from '../components/page-heading'

export function AboutPage() {
  return (
    <>
      <PageHeading title="Acerca del sistema" />
      <section className="about-card">
        <div className="about-brand">
          <div className="brand-name">Seline<span aria-hidden="true">.</span></div>
          <p>Colección de Melvi Franco</p>
        </div>
        <div className="about-copy">
          <span className="status-icon"><Monitor size={22} aria-hidden="true" /></span>
          <div>
            <h2>Aplicación de escritorio</h2>
            <p>Gestiona el inventario de la boutique. El servicio funciona en el equipo local.</p>
          </div>
        </div>
      </section>
    </>
  )
}
