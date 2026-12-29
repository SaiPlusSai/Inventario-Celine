import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { randomBytes } from 'node:crypto'
import { startLocalApi } from '../src/server'
import { createDatabase } from '../src/infrastructure/database'
import { digestSecret } from '../src/modules/access/credentials'
import { isolatedAccessDatabase } from './access-db-fixture'

const connection = process.env.SELINE_ACCESS_TEST_DATABASE_URL
const password = 'Frase local de prueba 34'
const userPassword = 'Otra frase de prueba 56'

describe.skipIf(!connection)('API de acceso PostgreSQL', () => {
  let api: Awaited<ReturnType<typeof startLocalApi>>
  let db: ReturnType<typeof createDatabase>
  const transportKey = randomBytes(32).toString('base64url')

  beforeAll(async () => {
    const databaseUrl = isolatedAccessDatabase(connection!)
    db = createDatabase(databaseUrl)
    api = await startLocalApi(0, { transportKey, databaseUrl })
  }, 20_000)
  afterAll(async () => { await api?.close(); await db?.$disconnect() })

  async function call(path: string, body?: object, token?: string, trusted = true) {
    const headers: Record<string, string> = {}
    if (trusted) headers['x-seline-desktop'] = transportKey
    if (token) headers.authorization = `Bearer ${token}`
    if (body) headers['content-type'] = 'application/json'
    const response = await fetch(`${api.origin}/api/access/${path}`, {
      method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined,
    })
    return { status: response.status, token: response.headers.get('x-seline-session') ?? undefined, data: await response.json() }
  }

  it('inicializa dos sucursales una vez y valida sesión, permisos, revocación y sucursal real', async () => {
    expect((await call('state', undefined, undefined, false)).status).toBe(403)
    expect(await call('state')).toMatchObject({ status: 200, data: { needsSetup: true, branchCount: 0 } })
    const credentials = { username: 'admin.local', password }
    const setup = { ...credentials, branches: ['Centro', 'Norte'] }
    expect((await call('setup', { ...setup, password: 'corta' })).status).toBe(400)
    expect((await call('setup', setup)).status).toBe(201)
    expect((await call('setup', setup)).status).toBe(409)
    expect((await call('session')).status).toBe(401)

    expect(await call('login', { ...credentials, password: 'incorrecta' })).toMatchObject({
      status: 401, data: { message: 'Usuario o contraseña incorrectos.' },
    })
    const { token: admin, data: adminSession } = await call('login', credentials)
    expect(admin).toMatch(/^[a-zA-Z0-9_-]{43}$/)
    expect(adminSession).toMatchObject({ username: credentials.username, activeBranchId: null })
    expect(adminSession).not.toHaveProperty('token')
    expect(adminSession).not.toHaveProperty('passwordHash')
    const [first, second] = adminSession.branches
    expect((await call(`branch/${first.id}`, undefined, admin)).status).toBe(403)
    expect(await call('branch', { branchId: second.id }, admin)).toMatchObject({ data: { activeBranchId: second.id } })
    expect((await call(`branch/${second.id}`, undefined, admin)).data.name).toBe('Norte')
    expect(await call('branch', { branchId: first.id }, admin)).toMatchObject({ data: { activeBranchId: first.id } })
    expect((await call(`branch/${first.id}`, undefined, admin)).data.name).toBe('Centro')

    expect((await call('roles', { name: 'Operación de sucursal' }, admin)).status).toBe(201)
    const { data: directory } = await call('admin', undefined, admin)
    const roleId = directory.roles.find((role: { name: string }) => role.name === 'Operación de sucursal').id
    expect((await call('grants', { roleId, permissionId: 'access.test.missing', granted: true }, admin)).status).toBe(404)
    expect((await call('permissions', { permissionId: 'access.test.example' }, admin)).status).toBe(201)
    expect((await call('grants', { roleId, permissionId: 'access.test.example', granted: true }, admin)).status).toBe(201)
    expect((await call('users', { username: 'operadora', password: userPassword, roleId, branchId: first.id }, admin)).status).toBe(201)

    const { token: employee, data: employeeSession } = await call('login', { username: 'operadora', password: userPassword })
    expect(employeeSession).toMatchObject({ activeBranchId: first.id, branches: [first] })
    expect((await call('branch', { branchId: second.id }, employee)).status).toBe(403)
    expect((await call(`branch/${second.id}`, undefined, employee)).status).toBe(403)
    expect((await call(`branch/${first.id}`, undefined, employee)).status).toBe(200)
    expect((await call('roles', { name: 'No autorizado' }, employee)).status).toBe(403)
    expect((await call('permissions', { permissionId: 'access.test.denied' }, employee)).status).toBe(403)

    const grant = { roleId, permissionId: 'access.permissions.manage' }
    expect((await call('grants', { ...grant, granted: true }, admin)).status).toBe(201)
    expect((await call('permissions', { permissionId: 'access.test.allowed' }, employee)).status).toBe(201)
    expect((await call('grants', { ...grant, granted: false }, admin)).status).toBe(201)
    expect((await call('permissions', { permissionId: 'access.test.revoked' }, employee)).status).toBe(403)

    const { data } = await call('admin', undefined, admin)
    const employeeId = data.users.find((user: { username: string }) => user.username === 'operadora').id
    expect((await call('users/update', { id: employeeId, enabled: false }, admin)).status).toBe(201)
    expect((await call('session', undefined, employee)).status).toBe(401)
    expect((await call('login', { username: 'operadora', password: userPassword })).status).toBe(401)
    expect((await call('logout', {}, admin)).status).toBe(200)
    expect((await call('session', undefined, admin)).status).toBe(401)
    const expiring = await call('login', credentials)
    if (!expiring.token) throw new Error('Se esperaba una sesión para verificar la caducidad.')
    await db.localSession.update({ where: { digest: digestSecret(expiring.token) }, data: { expiresAt: new Date(0) } })
    expect((await call('session', undefined, expiring.token)).status).toBe(401)
    expect((await call('login', credentials)).status).toBe(429)
  }, 20_000)
})
