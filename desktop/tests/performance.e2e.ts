import { _electron as electron, expect, test } from '@playwright/test'
import { PrismaClient } from '@prisma/client'
import { startLocalApi } from '@seline/backend'
import { randomBytes } from 'node:crypto'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { isolatedInventoryDatabase } from '../../backend/tests/inventory-db-fixture'

test('mide inicio, navegación y consultas en un catálogo aislado', async () => {
  const connection = process.env.SELINE_INVENTORY_TEST_DATABASE_URL
  test.skip(process.env.SELINE_BENCHMARK !== '1' || !connection, 'Medición bajo demanda.')
  test.setTimeout(180_000)
  if (new URL(connection!).hostname !== '127.0.0.1') throw new Error('La medición requiere PostgreSQL de pruebas local.')
  const database = await isolatedInventoryDatabase(connection!)
  const profile = await mkdtemp(join(tmpdir(), 'celine-bench-'))
  const db = new PrismaClient({ datasourceUrl: database.url })
  const transportKey = randomBytes(32).toString('base64url')
  const password = randomBytes(18).toString('base64url')
  const credentials = { username: 'admin.bench', password }
  const metrics: Record<string, unknown> = {}
  const queryDurations: number[] = []
  const previous = process.env.SELINE_BENCHMARK_BASELINE === '1'
  async function measure<T>(name: string, work: () => Promise<T>) {
    const began = performance.now()
    const result = await work()
    metrics[name] = Math.round((performance.now() - began) * 100) / 100
    return result
  }

  try {
    await measure('postgresConnectMs', () => db.$connect())
    await measure('postgresSelectMs', () => db.$queryRaw`SELECT 1`)
    const api = await measure('nestStartMs', () => startLocalApi(0, {
      databaseUrl: database.url, transportKey, onQueryDuration: ms => queryDurations.push(ms),
    }))
    let token = ''
    async function request(route: string, input: object) {
      const queryStart = queryDurations.length
      const response = await fetch(`${api.origin}/api/access/${route}`, {
        method: 'POST',
        headers: { 'x-seline-desktop': transportKey, 'content-type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify(input),
      })
      const body = await response.text()
      if (!response.ok) throw new Error(`${route} HTTP ${response.status}`)
      if (!previous && route !== 'setup' && route !== 'login') {
        const samples = queryDurations.slice(queryStart)
        const label = 'stockSearch' in input ? 'stockSearch' : 'view' in input ? input.view : 'action' in input ? input.action : route
        metrics[`sql_${label}`] = { queries: samples.length, summedMs: samples.reduce((a, b) => a + b, 0) }
      }
      return { data: JSON.parse(body), bytes: Buffer.byteLength(body), token: response.headers.get('x-seline-session') }
    }
    try {
      await request('setup', { ...credentials, branches: ['Centro', 'Norte'] })
      const login = await request('login', credentials)
      token = login.token!
      const [first, second] = await db.branch.findMany({ orderBy: { name: 'asc' } })
      const products = Array.from({ length: 1500 }, (_, i) => ({
        id: `p${i}`, name: `Prenda ${String(i).padStart(4, '0')}`, code: `P${i}`, categoryId: 'bench', salePrice: '12.25',
      }))
      await db.category.create({ data: { id: 'bench', name: 'Prendas' } })
      await db.product.createMany({ data: products })
      const variants = products.flatMap(product => ['M', 'L'].map(size => ({ id: product.id + size, productId: product.id, color: 'Rosa', size })))
      await db.variant.createMany({ data: variants })
      await db.stock.createMany({ data: variants.flatMap(variant => [first, second].map(b => ({ branchId: b.id, variantId: variant.id }))) })
      await db.$executeRaw`ANALYZE`
      await measure('branchHttpMs', () => request('branch', { branchId: first.id }))
      const stock = await db.stock.findUniqueOrThrow({ where: { variantId_branchId: { variantId: 'p0M', branchId: first.id } } })
      await measure('entryHttpMs', () => request('inventory', { action: 'entry', stockId: stock.id, quantity: 4, unitCost: '3.25', reasonId: 'purchase' }))
      const snapshot = await measure('snapshotHttpMs', () => request('inventory', { action: 'snapshot', branchId: first.id,
        ...(previous ? {} : { view: 'stock', stockPage: 0 }) }))
      metrics.snapshotBytes = snapshot.bytes
      const catalog = await measure('catalogHttpMs', () => request('inventory', { action: 'catalog', ...(previous ? {} : { page: 0 }) }))
      metrics.catalogBytes = catalog.bytes
      if (!previous) {
        expect(catalog.data.products).toHaveLength(8)
        expect(catalog.data.total).toBe(1500)
        expect(snapshot.data.stocks).toHaveLength(12)
        expect(snapshot.data.stockTotal).toBe(3000)
        const search = await request('inventory', { action: 'snapshot', branchId: first.id, view: 'stock',
          stockPage: 0, stockSearch: 'prenda 0000 · rosa / m', stockSort: 'quantity', descending: true })
        expect(search.data.stocks).toHaveLength(1)
        expect(search.data.stocks[0].quantity).toBe(4)
        const history = await measure('historyHttpMs', () => request('inventory', { action: 'snapshot', branchId: first.id, view: 'history' }))
        metrics.historyBytes = history.bytes
        expect(history.data.stocks).toHaveLength(0)
        expect(history.data.history).toHaveLength(1)
      }
      metrics.stockPlan = await db.$queryRaw`EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) SELECT id FROM "Stock" WHERE "branchId" = ${first.id} ORDER BY id LIMIT 12`
    } finally { await api.close() }

    const launch = performance.now()
    const app = await electron.launch({ args: [resolve(__dirname, '../..'), '--user-data-dir=' + profile],
      env: { ...process.env, DATABASE_URL: database.url, SELINE_API_PORT: '0' } })
    try {
      const page = await app.firstWindow()
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Performance.enable')
      metrics.electronWindowMs = Math.round(performance.now() - launch)
      await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible()
      metrics.electronLoginReadyMs = Math.round(performance.now() - launch)
      metrics.rendererDomMs = await page.evaluate(() => performance.getEntriesByType('navigation')
        .map(entry => (entry as PerformanceNavigationTiming).domContentLoadedEventEnd)[0])
      await page.getByLabel('Usuario', { exact: true }).fill(credentials.username)
      await page.getByLabel('Contraseña', { exact: true }).fill(password)
      await page.getByRole('button', { name: 'Iniciar sesión' }).click()
      await page.getByLabel('Sucursal activa').selectOption({ label: 'Centro' })
      const rendererStart = await cdp.send('Performance.getMetrics')
      const visit = async (name: string, table: string) => {
        await page.getByRole('link', { name, exact: true }).click()
        await expect(page.getByRole('table', { name: table, exact: true })).toBeVisible()
      }
      await measure('catalogUiMs', () => visit('Productos', 'Productos'))
      await measure('stockUiMs', () => visit('Inventario', 'Existencias'))
      await expect(page.getByRole('cell', { name: '4', exact: true })).toBeVisible()
      await measure('branchUiMs', async () => {
        await page.getByLabel('Sucursal activa').selectOption({ label: 'Norte' })
        await expect(page.getByText('Cambiando sucursal…')).toHaveCount(0)
        await expect(page.getByRole('table', { name: 'Existencias' })).toBeVisible()
        await expect(page.getByRole('cell', { name: '4', exact: true })).toHaveCount(0)
      })
      await measure('historyUiMs', () => visit('Movimientos', 'Historial de movimientos'))
      await measure('catalogRevisitUiMs', () => visit('Productos', 'Productos'))
      const rendererEnd = await cdp.send('Performance.getMetrics')
      for (const name of ['ScriptDuration', 'LayoutDuration', 'LayoutCount', 'Nodes']) {
        const start = rendererStart.metrics.find(value => value.name === name)?.value ?? 0
        const end = rendererEnd.metrics.find(value => value.name === name)?.value ?? 0
        metrics[name] = Math.round((end - start) * (name.endsWith('Duration') ? 1000 : 1) * 100) / 100
      }
    } finally { await app.close() }
  } finally {
    await db.$disconnect()
    await database.drop()
    await rm(profile, { recursive: true })
    const evidence = test.info().outputPath('mediciones.json')
    await writeFile(evidence, JSON.stringify(metrics, null, 2))
    await test.info().attach('mediciones', { path: evidence, contentType: 'application/json' })
    console.log(JSON.stringify({ ...metrics, stockPlan: undefined }))
  }
})
