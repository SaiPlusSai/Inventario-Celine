import { useState } from 'react'
import { ArrowLeftRight, Boxes, CircleHelp, LayoutDashboard, LogOut, Shirt, Users } from 'lucide-react'
import { Navigate, NavLink, Route, Routes } from 'react-router'
import { AboutPage } from './pages/about-page'
import { WorkspacePage } from './pages/workspace-page'
import { AccessGate, type AccessContext } from './features/access/access-gate'
import { AdminPage, canManage } from './features/access/admin-page'
import { InventoryPage } from './features/inventory/inventory-page'

export function App() {
  if (!window.seline?.access) return <Shell />
  return <AccessGate>{context => <Shell access={context} needsConfiguration={!context} />}</AccessGate>
}

function Shell({ access, needsConfiguration }: { access?: AccessContext; needsConfiguration?: boolean }) {
  const [changing, setChanging] = useState(false)
  const [error, setError] = useState('')
  const session = access?.session
  const inventory = session?.permissions.includes('inventory.read') ? session : undefined
  async function changeBranch(branchId: string) {
    if (!access || changing || !branchId) return
    setChanging(true)
    setError('')
    try { await access.selectBranch(branchId) } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo cambiar de sucursal.')
    } finally { setChanging(false) }
  }
  return (
    <div className="shell">
      <a href="#content" className="skip-link" onClick={event => {
        event.preventDefault()
        document.getElementById('content')?.focus()
      }}>Ir al contenido</a>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-name">Seline<span aria-hidden="true">.</span></div>
          <p>Colección de Melvi Franco</p>
        </div>
        <nav aria-label="Navegación principal">
          <NavLink to="/" end><LayoutDashboard size={18} aria-hidden="true" /> Panel de trabajo</NavLink>
          {inventory && <>
            <NavLink to="/productos"><Shirt size={18} aria-hidden="true" /> Productos</NavLink>
            <NavLink to="/inventario"><Boxes size={18} aria-hidden="true" /> Inventario</NavLink>
            <NavLink to="/movimientos"><ArrowLeftRight size={18} aria-hidden="true" /> Movimientos</NavLink>
          </>}
          {canManage(session) && <NavLink to="/acceso"><Users size={18} aria-hidden="true" /> Administración de acceso</NavLink>}
          <NavLink to="/acerca"><CircleHelp size={18} aria-hidden="true" /> Acerca del sistema</NavLink>
        </nav>
        {access && <div className="sidebar-session">
          <strong>{access.session.username}</strong><p>{access.session.role}</p>
          <button type="button" onClick={() => void access.logout().catch(() => undefined)}>
            <LogOut size={16} aria-hidden="true" /> Cerrar sesión
          </button>
        </div>}
      </aside>
      <main id="content" tabIndex={-1}>
        <header className="topbar">
          <span>Gestión de inventario</span>
          {session && <label className="branch-picker">Sucursal activa
            <select value={session.activeBranchId ?? ''} disabled={changing || session.branches.length < 2}
              onChange={event => void changeBranch(event.target.value)}>
              <option value="" disabled>Selecciona una sucursal</option>
              {session.branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
            </select>
          </label>}
        </header>
        <div className="content">
          {changing && <p aria-live="polite">Cambiando sucursal…</p>}
          {error && <p role="alert" className="access-error">{error}</p>}
          {needsConfiguration && <p className="local-setup-note">Configura PostgreSQL local y vuelve a abrir la aplicación para habilitar el acceso.</p>}
          <Routes>
            <Route path="/" element={<WorkspacePage />} />
            <Route path="/acerca" element={<AboutPage />} />
            {inventory && <>
              <Route path="/productos" element={<InventoryPage key="catalog" session={inventory} panel="catalog" />} />
              <Route path="/inventario" element={<InventoryPage key={'stock' + inventory.activeBranchId} session={inventory} panel="stock" />} />
              <Route path="/movimientos" element={<InventoryPage key={'history' + inventory.activeBranchId} session={inventory} panel="history" />} />
            </>}
            {access && canManage(session) && <Route path="/acceso" element={<AdminPage session={access.session} sessionEnded={access.logout} />} />}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  )
}
