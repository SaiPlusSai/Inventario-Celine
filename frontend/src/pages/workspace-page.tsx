import { ArrowLeftRight, ArrowUpRight, Boxes, Shirt } from 'lucide-react'
import { Link } from 'react-router'

const editorial = new URL('../features/access/assets/login-editorial.png', import.meta.url).href

const shortcuts = [
  { to: '/productos', title: 'Productos', description: 'Consulta prendas, fotografías y variantes.', icon: Shirt },
  { to: '/inventario', title: 'Inventario', description: 'Revisa las existencias de tu sucursal.', icon: Boxes },
  { to: '/movimientos', title: 'Movimientos', description: 'Consulta las entradas, salidas y traslados.', icon: ArrowLeftRight },
]

export function WorkspacePage({ inventoryAvailable = false }: { inventoryAvailable?: boolean }) {
  return (
    <>
      <section className="workspace-hero" aria-labelledby="workspace-title">
        <div className="workspace-intro">
          <p className="workspace-brand">Seline Colección de Melvi Franco</p>
          <h1 id="workspace-title">Panel de trabajo</h1>
          <p>{inventoryAvailable
            ? 'Consulta tu catálogo y organiza el inventario de la boutique.'
            : 'Accede a las herramientas disponibles de Seline.'}</p>
        </div>
        <img src={editorial} alt="" width={1024} height={1280} />
      </section>
      {inventoryAvailable && <section className="workspace-shortcuts" aria-labelledby="shortcuts-title">
        <h2 id="shortcuts-title">Accesos directos</h2>
        <div className="shortcut-grid">
          {shortcuts.map(({ to, title, description, icon: Icon }) => <Link key={to} to={to} className="shortcut">
            <span className="shortcut-icon"><Icon size={21} aria-hidden="true" /></span>
            <span><strong>{title}</strong><small>{description}</small></span>
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>)}
        </div>
      </section>}
    </>
  )
}
