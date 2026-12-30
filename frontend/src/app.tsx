import { lazy, Suspense, useState } from 'react'
import { ArrowLeftRight, Boxes, CircleHelp, Folder, LayoutDashboard, MapPin, Settings, Shirt, Tag, Users } from 'lucide-react'
import { Navigate, NavLink, Route, Routes } from 'react-router'
import { AboutPage } from './pages/about-page'
import { WorkspacePage } from './pages/workspace-page'
import { SettingsPage } from './pages/settings-page'
import { AccessGate, type AccessContext } from './features/access/access-gate'
import { canManage } from './features/access/access-permissions'
import { UserProfileMenu } from './components/user-profile-menu'
import { ViewState } from './components/view-state'

const AdminPage = lazy(() => import('./features/access/admin-page').then(module => ({ default: module.AdminPage })))
const InventoryPage = lazy(() => import('./features/inventory/inventory-page').then(module => ({ default: module.InventoryPage })))
const TaxonomyPage = lazy(() => import('./features/inventory/taxonomy-page').then(module => ({ default: module.TaxonomyPage })))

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
        <div className="sidebar-scroll">
        <nav aria-label="Navegación principal">
          <NavLink to="/" end><LayoutDashboard size={18} aria-hidden="true" /> Panel de trabajo</NavLink>
          {inventory && <>
            <NavLink to="/productos"><Shirt size={18} aria-hidden="true" /> Productos</NavLink>
            <NavLink to="/categorias"><Folder size={18} aria-hidden="true" /> Categorías</NavLink>
            <NavLink to="/marcas"><Tag size={18} aria-hidden="true" /> Marcas</NavLink>
            <NavLink to="/inventario"><Boxes size={18} aria-hidden="true" /> Inventario</NavLink>
            <NavLink to="/movimientos"><ArrowLeftRight size={18} aria-hidden="true" /> Movimientos</NavLink>
          </>}
          {canManage(session) && <NavLink to="/acceso"><Users size={18} aria-hidden="true" /> Administración de acceso</NavLink>}
          <NavLink to="/configuracion"><Settings size={18} aria-hidden="true" /> Configuración</NavLink>
          <NavLink to="/acerca"><CircleHelp size={18} aria-hidden="true" /> Acerca del sistema</NavLink>
        </nav>
        </div>
        {access && <UserProfileMenu username={access.session.username} role={access.session.role} onLogout={access.logout} />}
      </aside>
      <main id="content" tabIndex={-1}>
        <header className="topbar">
          <span>Gestión de inventario</span>
          {session && <label className="branch-picker"><span><MapPin size={16} aria-hidden="true" /> Sucursal activa</span>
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
          <Suspense fallback={<ViewState kind="loading">Cargando vista…</ViewState>}><Routes>
            <Route path="/" element={<WorkspacePage inventoryAvailable={Boolean(inventory)} />} />
            <Route path="/acerca" element={<AboutPage />} />
            <Route path="/configuracion" element={<SettingsPage />} />
            {inventory && <>
              <Route path="/productos" element={<InventoryPage key="catalog" session={inventory} panel="catalog" />} />
              <Route path="/categorias" element={<TaxonomyPage key="category" kind="category"
                username={inventory.username} canEdit={inventory.permissions.includes('inventory.catalog.manage')} />} />
              <Route path="/marcas" element={<TaxonomyPage key="brand" kind="brand"
                username={inventory.username} canEdit={inventory.permissions.includes('inventory.catalog.manage')} />} />
              <Route path="/inventario" element={<InventoryPage key={'stock' + inventory.activeBranchId} session={inventory} panel="stock" />} />
              <Route path="/movimientos" element={<InventoryPage key={'history' + inventory.activeBranchId} session={inventory} panel="history" />} />
            </>}
            {access && canManage(session) && <Route path="/acceso" element={<AdminPage session={access.session} sessionEnded={access.logout} />} />}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes></Suspense>
        </div>
      </main>
    </div>
  )
}
