import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { AdminData, Session } from '@seline/desktop/contract'
import { Button } from '../../components/button'
import { PageHeading } from '../../components/page-heading'
import { ViewState } from '../../components/view-state'
import { AccessError, requestAccess } from './access-service'
import { UsersTable } from './users-table'
import { createPermission, rolePermission, userPermission } from './access-permissions'

function value(form: FormData, name: string) { return String(form.get(name) ?? '') }

function SaveForm({ children, label, action, saved }: {
  children: ReactNode
  label: string
  action: (data: FormData) => Promise<unknown>
  saved: () => Promise<void>
}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = event.currentTarget
    const values = new FormData(form)
    setPending(true)
    setError('')
    setSuccess(false)
    try {
      await action(values)
      await saved()
      form.reset()
      setSuccess(true)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo guardar.')
    } finally {
      setPending(false)
    }
  }
  return <form className="access-form" onSubmit={submit}>
    <fieldset disabled={pending}>{children}</fieldset>
    {error && <p className="access-error" role="alert">{error}</p>}
    {success && <p className="access-success" role="status">Cambios guardados.</p>}
    <Button disabled={pending} type="submit">{pending ? 'Guardando…' : label}</Button>
  </form>
}

function UserFields({ data, current }: { data: AdminData; current?: AdminData['users'][number] }) {
  const id = useId()
  return <>
    {!current && <label>Usuario
      <input name="username" autoComplete="off" spellCheck={false} minLength={3} maxLength={64}
        pattern="[A-Za-z0-9._\-]{3,64}" required />
    </label>}
    <label>{current ? 'Nueva contraseña (opcional)' : 'Contraseña'}
      <input name="password" autoComplete="new-password" type="password" minLength={12} maxLength={128} required={!current} />
    </label>
    <div className="access-field"><label htmlFor={id + '-role'}>Rol</label><select id={id + '-role'} name="roleId" required defaultValue={current?.roleId ?? ''}>
      <option value="" disabled>Selecciona un rol</option>
      {data.roles.filter(role => role.id !== 'general-administrator').map(role => <option key={role.id} value={role.id}>{role.name}</option>)}
    </select></div>
    <div className="access-field"><label htmlFor={id + '-branch'}>Sucursal</label><select id={id + '-branch'} name="branchId" required defaultValue={current?.branchId ?? ''}>
      <option value="" disabled>Selecciona una sucursal</option>
      {data.branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
    </select></div>
    {current && <label>Estado<select name="enabled" defaultValue={String(current.enabled)}>
      <option value="true">Activo</option><option value="false">Inactivo</option>
    </select></label>}
  </>
}

export function AdminPage({ session, sessionEnded }: { session: Session; sessionEnded: () => Promise<void> }) {
  const [panel, setPanel] = useState<'users' | 'roles' | 'permissions'>(
    session.permissions.includes(userPermission) ? 'users' : session.permissions.includes(rolePermission) ? 'roles' : 'permissions',
  )
  const [editUser, setEditUser] = useState<string | null>(null)
  const query = useQuery({
    queryKey: ['access-admin', session.username], queryFn: () => requestAccess('admin', undefined),
    retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false,
  })
  if (query.isPending) return <><PageHeading title="Administración de acceso" />
    <ViewState kind="loading">Cargando administración…</ViewState></>
  if (query.error) return <section>
    <PageHeading title="Administración de acceso" /><ViewState kind="error">{query.error.message}</ViewState>
    <div className="access-form">{query.error instanceof AccessError && query.error.status === 401
      ? <Button onClick={() => void sessionEnded()}>Volver a iniciar sesión</Button>
      : <Button onClick={() => void query.refetch()}>Volver a intentar</Button>}</div>
  </section>

  const data = query.data
  const current = data.users.find(user => user.id === editUser)
  const refresh = async () => { await query.refetch({ throwOnError: true }) }

  return <>
    <PageHeading title="Administración de acceso" description="Administra las cuentas, los roles y los permisos de la boutique." />
    <div role="group" aria-label="Secciones de acceso" className="access-tabs">
      {session.permissions.includes(userPermission) && <button type="button" aria-pressed={panel === 'users'} onClick={() => setPanel('users')}>Usuarios</button>}
      {session.permissions.includes(rolePermission) && <button type="button" aria-pressed={panel === 'roles'} onClick={() => setPanel('roles')}>Roles</button>}
      {session.permissions.includes(createPermission) && <button type="button" aria-pressed={panel === 'permissions'} onClick={() => setPanel('permissions')}>Permisos</button>}
    </div>
    {panel === 'users' && <>
      <UsersTable data={data} edit={setEditUser} currentUsername={session.username} />
      <section className="access-card user-editor">
        <h2>{current ? `Editar a ${current.username}` : 'Crear usuario'}</h2>
        {current && <button className="access-link" type="button" onClick={() => setEditUser(null)}>Cancelar edición</button>}
        <SaveForm key={current?.id ?? 'create'} label={current ? 'Guardar usuario' : 'Crear usuario'} saved={refresh} action={form => {
          const roleId = value(form, 'roleId')
          const branchId = value(form, 'branchId')
          const password = value(form, 'password')
          return current
            ? requestAccess('updateUser', { id: current.id, roleId, branchId, password: password || undefined, enabled: value(form, 'enabled') === 'true' })
            : requestAccess('createUser', { username: value(form, 'username'), roleId, branchId, password })
        }}><UserFields data={data} current={current} /></SaveForm>
      </section>
    </>}
    {panel === 'roles' && <div className="access-grid">
      <section className="access-card"><h2>Crear rol</h2>
        <SaveForm label="Crear rol" saved={refresh} action={form => requestAccess('createRole', { name: value(form, 'name') })}>
          <label>Nombre del rol<input name="name" maxLength={80} required /></label>
        </SaveForm>
      </section>
      <section className="access-card"><h2>Asignar o retirar permiso</h2>
        <SaveForm label="Guardar permiso del rol" saved={refresh} action={form => requestAccess('grant', {
          roleId: value(form, 'roleId'), permissionId: value(form, 'permissionId'), granted: value(form, 'granted') === 'true',
        })}>
          <label>Rol<select name="roleId" required defaultValue=""><option value="" disabled>Selecciona un rol</option>
            {data.roles.map(role => <option value={role.id} key={role.id}>{role.name}</option>)}
          </select></label>
          <label>Permiso<select name="permissionId" required defaultValue=""><option value="" disabled>Selecciona un permiso</option>
            {data.permissions.map(permission => <option value={permission.id} key={permission.id}>{permission.id}</option>)}
          </select></label>
          <label>Acción<select name="granted"><option value="true">Asignar</option><option value="false">Retirar</option></select></label>
        </SaveForm>
      </section>
      <section className="access-card"><h2>Permisos vigentes por rol</h2>
        <dl className="access-grants">{data.roles.map(role => <div key={role.id}>
          <dt>{role.name}</dt><dd>{role.grants.map(grant => grant.permissionId).sort().join(', ') || 'Sin permisos asignados'}</dd>
        </div>)}</dl>
      </section>
    </div>}
    {panel === 'permissions' && <div className="access-grid">
      <section className="access-card"><h2>Crear permiso</h2>
        <SaveForm label="Crear permiso" saved={refresh}
          action={form => requestAccess('createPermission', { permissionId: value(form, 'permissionId') })}>
          <label>Código del permiso<input name="permissionId" maxLength={128} placeholder="módulo.acción…" required spellCheck={false} /></label>
        </SaveForm>
      </section>
      <section className="access-card"><h2>Permisos registrados</h2>
        <ul className="access-grants">{data.permissions.map(permission => <li key={permission.id}>{permission.id}</li>)}</ul>
      </section>
    </div>}
  </>
}
