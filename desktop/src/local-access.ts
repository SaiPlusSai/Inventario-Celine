import { accessInputs } from '@seline/backend/access-input'
import { inventoryInput } from '@seline/backend/inventory-input'
import type { AccessOperation, AccessResult } from './contract'

const routes = {
  state: 'state', setup: 'setup', login: 'login', session: 'session', logout: 'logout', branch: 'branch',
  admin: 'admin', createUser: 'users', updateUser: 'users/update', createRole: 'roles',
  createPermission: 'permissions', grant: 'grants', inventory: 'inventory',
} satisfies Partial<Record<AccessOperation, string>>
const getOperations = new Set<AccessOperation>(['state', 'session', 'admin'])

export class LocalAccess {
  private token: string | undefined

  constructor(private readonly transportKey: string, private readonly resolveOrigin: () => Promise<string | undefined>) {}

  async request(operation: unknown, input: unknown): Promise<AccessResult<unknown>> {
    if (typeof operation !== 'string' || !Object.hasOwn(routes, operation)) {
      return { ok: false, status: 400, message: 'Operación no disponible.' }
    }
    const key = operation as keyof typeof routes
    const schema = key === 'inventory' ? inventoryInput
      : Object.hasOwn(accessInputs, key) ? accessInputs[key as keyof typeof accessInputs] : undefined
    const parsed = schema?.safeParse(input)
    if (parsed ? !parsed.success : input !== undefined) {
      return { ok: false, status: 400, message: 'Revisa el formato de los datos.' }
    }
    const previousToken = this.token
    if (key === 'session' && !previousToken) return { ok: true, data: null }
    if (key === 'logout') {
      this.token = undefined
      if (!previousToken) return { ok: true, data: { closed: true } }
    }
    const origin = await this.resolveOrigin()
    if (!origin && key === 'state') return { ok: true, data: { configured: false, needsSetup: false, branchCount: 0 } }
    if (!origin) return { ok: false, status: 503, message: 'No se pudo conectar al servicio local.' }
    try {
      const headers: Record<string, string> = { 'x-seline-desktop': this.transportKey }
      if (previousToken) headers.authorization = `Bearer ${previousToken}`
      if (parsed) headers['content-type'] = 'application/json'
      const response = await fetch(`${origin}/api/access/${routes[key]}`, {
        method: getOperations.has(key) ? 'GET' : 'POST',
        headers, redirect: 'error', body: parsed?.success ? JSON.stringify(parsed.data) : undefined,
        signal: AbortSignal.timeout(key === 'inventory' ? 55000 : 8000),
      })
      const body = await response.json()
      if (!response.ok) {
        if (response.status === 401 && key !== 'login' && this.token === previousToken) this.token = undefined
        if (response.status === 401 && key === 'session') return { ok: true, data: null }
        return {
          ok: false, status: response.status,
          message: typeof body.message === 'string' ? body.message : 'No se pudo completar la operación.',
        }
      }
      if (key === 'login') this.token = response.headers.get('x-seline-session') ?? undefined
      return { ok: true, data: body }
    } catch {
      return { ok: false, status: 503, message: 'No se pudo conectar al servicio local.' }
    }
  }

  async close() {
    if (this.token) await this.request('logout', undefined)
  }
}
