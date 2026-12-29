import { describe, expect, it } from 'vitest'
import { readApiPort } from '../src/config'
import { startLocalApi } from '../src/server'

describe('Configuración local', () => {
  it('usa un puerto disponible por defecto y admite uno explícito', () => {
    expect(readApiPort(undefined)).toBe(0)
    expect(readApiPort('18080')).toBe(18080)
  })

  it.each(['', '-1', '65536', '3.5', 'abc'])('rechaza el valor %j', value => {
    expect(() => readApiPort(value)).toThrow('SELINE_API_PORT')
  })
})

it('sirve estado y OpenAPI en loopback y libera el puerto al cerrar', async () => {
  const api = await startLocalApi(0)
  try {
    expect(new URL(api.origin).hostname).toBe('127.0.0.1')
    const health = await fetch(api.origin + '/api/health')
    expect(health.ok).toBe(true)
    expect(await health.json()).toEqual({ status: 'ok' })

    const docs = await fetch(api.origin + '/api/docs-json')
    expect(docs.ok).toBe(true)
    expect((await docs.json()).paths['/api/health'].get.responses['200']).toBeDefined()
  } finally {
    await api.close()
  }
  await expect(fetch(api.origin + '/api/health')).rejects.toThrow()
})
