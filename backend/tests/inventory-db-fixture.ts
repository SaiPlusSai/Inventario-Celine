import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { PrismaClient } from '@prisma/client'

export function isolatedInventoryDatabase(connection: string) {
  const url = new URL(connection)
  const ref = 'klzfnrklucthekinkggr'
  const authorizedSupabase = url.hostname.endsWith('.pooler.supabase.com')
    && decodeURIComponent(url.username).endsWith('.' + ref) && url.searchParams.get('schema') === 'celine'
  const disposableLocal = url.hostname === '127.0.0.1' && url.pathname.endsWith('_phase4')
  if (!authorizedSupabase && !disposableLocal) throw new Error('Destino de pruebas no autorizado.')
  const schemaName = 'celine_inventory_test_' + randomUUID().replaceAll('-', '')
  url.searchParams.set('schema', schemaName)
  const root = resolve(__dirname, '../..')
  const drop = async () => {
    const db = new PrismaClient({ datasourceUrl: url.href })
    try {
      if (!/^celine_inventory_test_[0-9a-f]{32}$/.test(schemaName)) throw new Error('Esquema inesperado.')
      await db.$executeRawUnsafe('DROP SCHEMA IF EXISTS "' + schemaName + '" CASCADE')
    } finally { await db.$disconnect() }
  }
  try {
    execFileSync(process.execPath, [
      resolve(root, 'node_modules/prisma/build/index.js'), 'migrate', 'deploy',
      '--schema', resolve(root, 'backend/prisma/schema.prisma'),
    ], { cwd: root, env: { ...process.env, DATABASE_URL: url.href }, stdio: 'pipe', timeout: 45000 })
  } catch {
    return drop().then(() => { throw new Error('No se pudieron aplicar las migraciones en el esquema de prueba.') })
  }
  return Promise.resolve({ url: url.href, drop })
}
