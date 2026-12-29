import type { AccessOperation, AccessOperations } from '@seline/desktop/contract'
import '../service-status/service'

export class AccessError extends Error {
  constructor(message: string, readonly status: number) { super(message) }
}

export async function requestAccess<K extends AccessOperation>(operation: K, input: AccessOperations[K]['input']) {
  const bridge = window.seline
  if (!bridge?.access) throw new AccessError('Abre la aplicación de escritorio.', 503)
  const result = await bridge.access(operation, input)
  if (!result.ok) throw new AccessError(result.message, result.status)
  return result.data
}
