import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'

// Prisma creates the isolated schema on deploy in the designated disposable database.
export function isolatedAccessDatabase(connection: string) {
  const url = new URL(connection)
  if (url.hostname !== '127.0.0.1' || !url.pathname.endsWith('_phase4')) {
    throw new Error('Usa una base desechable en 127.0.0.1 cuyo nombre termine en _phase4.')
  }
  url.searchParams.set('schema', 'access_' + randomUUID().replaceAll('-', ''))
  const root = resolve(__dirname, '../..')
  execFileSync(process.execPath, [
    resolve(root, 'node_modules/prisma/build/index.js'), 'migrate', 'deploy',
    '--schema', resolve(root, 'backend/prisma/schema.prisma'),
  ], { cwd: root, env: { ...process.env, DATABASE_URL: url.href }, stdio: 'pipe' })
  return url.href
}
