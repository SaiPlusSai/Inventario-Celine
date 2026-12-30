import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { randomBytes } from 'node:crypto'
import { startLocalApi } from '../src/server'
import { isolatedInventoryDatabase } from './inventory-db-fixture'

const connection = process.env.SELINE_INVENTORY_TEST_DATABASE_URL

describe.skipIf(!connection)('Inventario API PostgreSQL', () => {
  let api: Awaited<ReturnType<typeof startLocalApi>>
  let database: Awaited<ReturnType<typeof isolatedInventoryDatabase>>
  const transportKey = randomBytes(32).toString('base64url')
  const password = randomBytes(24).toString('base64url')
  beforeAll(async () => {
    database = await isolatedInventoryDatabase(connection!)
    api = await startLocalApi(0, { transportKey, databaseUrl: database.url })
  }, 65_000)
  afterAll(async () => {
    await api?.close()
    await database?.drop()
  }, 20_000)

  async function call(path: string, body: object | undefined, token?: string) {
    const headers: Record<string, string> = { 'x-seline-desktop': transportKey }
    if (body) headers['content-type'] = 'application/json'
    if (token) headers.authorization = `Bearer ${token}`
    const response = await fetch(`${api.origin}/api/access/${path}`, {
      method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined,
    })
    return { status: response.status, data: await response.json(), token: response.headers.get('x-seline-session') ?? undefined }
  }

  it('gestiona el catálogo, evita cruces de sucursal y registra movimientos FIFO y reversiones', async () => {
    const login = { username: 'admin.prueba', password }
    expect((await call('setup', { ...login, branches: ['Centro', 'Norte'] })).status).toBe(201)
    const { token, data: user } = await call('login', login)
    expect(user.permissions).toContain('inventory.movements.manage')
    const [first, second] = user.branches
    const inventory = (body: object) => call('inventory', body, token)
    const select = async (branchId: string) => expect((await call('branch', { branchId }, token)).status).toBe(200)
    const snapshot = async (branchId: string) => {
      const response = await inventory({ action: 'snapshot', branchId })
      expect(response.status).toBe(200)
      return response.data
    }

    await select(first.id)
    const category = (await inventory({ action: 'taxonomy', kind: 'category', name: 'Blusas' })).data
    const brand = (await inventory({ action: 'taxonomy', kind: 'brand', name: 'Azahar' })).data
    const values = { action: 'product', name: 'Blusa Ada', code: 'BL-01', categoryId: category.id,
      brandId: brand.id, variants: [{ color: 'Rosa', size: 'M', salePrice: '12.25' }, { color: 'Rosa', size: 'L', salePrice: '13.00' }] }
    expect((await inventory({ ...values, variants: [{ color: 'Rosa', size: 'M', salePrice: '12.250' }] })).status).toBe(400)
    expect((await inventory(values)).status).toBe(200)
    const catalog = (await inventory({ action: 'catalog' })).data
    expect(catalog.products).toHaveLength(1)
    expect((await inventory({ action: 'taxonomyList', kind: 'category' })).data)
      .toEqual(expect.arrayContaining([expect.objectContaining({ id: category.id, _count: { products: 1 } })]))
    expect((await inventory({ action: 'taxonomyDetail', kind: 'brand', id: brand.id })).data)
      .toMatchObject({ id: brand.id, _count: { products: 1 } })
    expect((await inventory({ action: 'taxonomyDelete', kind: 'category', id: category.id })).status).toBe(409)
    expect((await inventory({ action: 'taxonomyDelete', kind: 'brand', id: brand.id })).status).toBe(409)
    for (const kind of ['category', 'brand']) {
      const unused = (await inventory({ action: 'taxonomy', kind, name: 'Temporal' })).data
      expect((await inventory({ action: 'taxonomyDelete', kind, id: unused.id })).status).toBe(200)
      expect((await inventory({ action: 'taxonomyDetail', kind, id: unused.id })).status).toBe(404)
    }
    expect((await call('roles', { name: 'Consulta catálogo' }, token)).status).toBe(201)
    const readerDirectory = (await call('admin', undefined, token)).data
    const readerRole = readerDirectory.roles.find((role: { name: string }) => role.name === 'Consulta catálogo').id
    expect((await call('grants', { roleId: readerRole, permissionId: 'inventory.read', granted: true }, token)).status).toBe(201)
    expect((await call('users', { username: 'consulta.catalogo', password, roleId: readerRole, branchId: first.id }, token)).status).toBe(201)
    const reader = (await call('login', { username: 'consulta.catalogo', password })).token
    expect((await call('inventory', { action: 'taxonomyList', kind: 'category' }, reader)).status).toBe(200)
    expect((await call('inventory', { action: 'taxonomyDelete', kind: 'category', id: category.id }, reader)).status).toBe(403)
    expect((await call('inventory', { action: 'taxonomy', kind: 'brand', name: 'No autorizado' }, reader)).status).toBe(403)
    expect((await inventory({ action: 'catalog', page: 0, categoryId: category.id, brandId: brand.id })).data.total).toBe(1)
    expect((await inventory({ action: 'catalog', page: 0, brandId: 'missing-brand' })).data.total).toBe(0)
    expect((await inventory({ action: 'reasonsList' })).data).toEqual(expect.arrayContaining([
      expect.objectContaining({ isEntry: true }), expect.objectContaining({ isEntry: false }),
    ]))
    const created = catalog.products[0]
    expect((await inventory({ ...values, id: created.id, name: 'Blusa Ada editada',
      variants: created.variants.map((v: { id: string; color: string; size: string; salePrice: string }) => ({ id: v.id, color: v.color, size: v.size, salePrice: v.salePrice })) })).status).toBe(200)

    let origin = await snapshot(first.id)
    const stockId = origin.stocks.find((row: { variant: { size: string } }) => row.variant.size === 'M').id
    const exchangeStock = origin.stocks.find((row: { id: number }) => row.id !== stockId).id
    expect((await inventory({ action: 'entry', stockId, quantity: 10, reasonId: 'purchase' })).status).toBe(400)
    expect((await inventory({ action: 'entry', stockId, quantity: 10, reasonId: 'purchase', unitCost: '5.25' })).status).toBe(200)
    expect((await inventory({ action: 'issue', stockId, quantity: 11, reasonId: 'gift' })).status).toBe(422)
    expect((await inventory({ action: 'send', stockId, quantity: 10 })).status).toBe(200)
    origin = await snapshot(first.id)
    const shipment = origin.pending[0].id
    expect(origin.pending[0]).toMatchObject({ direction: 'outgoing', quantity: 10 })
    expect((await inventory({ action: 'snapshot', branchId: second.id })).status).toBe(403)

    await select(second.id)
    const destination = await snapshot(second.id)
    const receivingStock = destination.stocks.find((row: { variant: { size: string } }) => row.variant.size === 'M').id
    expect((await inventory({ action: 'entry', stockId, quantity: 1, reasonId: 'purchase', unitCost: '1' })).status).toBe(403)
    const receipt = { action: 'receive', stockId: receivingStock, originalId: shipment, quantity: 7 }
    const concurrent = await Promise.all([inventory(receipt), inventory(receipt)])
    expect(concurrent.map(response => response.status).sort()).toEqual([200, 422])
    const partial = await snapshot(second.id)
    expect(partial.pending[0]).toMatchObject({ direction: 'incoming', quantity: 3 })
    expect(partial.history[0].layers[0]).toMatchObject({ unitCost: '5.25', quantity: 7 })
    expect(partial.history[0].originalId).toBe(shipment)

    await select(first.id)
    expect((await inventory({ action: 'reverse', originalId: shipment, notes: 'Corrección de envío' })).status).toBe(200)
    const replenished = await snapshot(first.id)
    expect(replenished.pending).toHaveLength(0)
    expect(replenished.history[0]).toMatchObject({ kind: 'REVERSAL_IN', quantity: 10, originalId: shipment })
    expect(replenished.history[0].layers[0]).toMatchObject({ unitCost: '5.25', quantity: 10 })

    expect((await inventory({ action: 'exchange', stockId, quantity: 2, incomingStockId: exchangeStock,
      incomingQuantity: 1, unitCost: '7.50' })).status).toBe(200)
    const exchanged = await snapshot(first.id)
    const pair = exchanged.history.find((row: { kind: string }) => row.kind === 'EXCHANGE_OUT')
    expect((await inventory({ action: 'reverse', originalId: pair.id, notes: 'Intercambio corregido' })).status).toBe(200)
    expect((await inventory({ action: 'sale', stockId, quantity: 1, salePrice: '8.20' })).status).toBe(200)
    const sold = (await snapshot(first.id)).history[0]
    expect((await inventory({ action: 'return', stockId, quantity: 1, originalId: sold.id })).status).toBe(200)
    expect((await snapshot(first.id)).history[0].layers[0].unitCost).toBe('5.25')
    expect((await inventory({ action: 'unknownReturn', stockId, quantity: 1, description: 'Sin comprobante' })).status).toBe(200)
    const incidentId = (await snapshot(first.id)).incidents[0].id
    const confirmation = { action: 'confirmCost', incidentId, unitCost: '2.10', reason: 'Comprobante recuperado' }
    expect((await inventory(confirmation)).status).toBe(403)
    expect((await call('grants', { roleId: 'general-administrator', permissionId: 'inventory.cost.confirm', granted: true }, token)).status).toBe(201)
    expect((await inventory(confirmation)).status).toBe(200)
    expect((await snapshot(first.id)).incidents).toHaveLength(0)

    const roleLogin = { username: 'operadora.prueba', password }
    expect((await call('roles', { name: 'Lectura de inventario' }, token)).status).toBe(201)
    const directory = (await call('admin', undefined, token)).data
    const roleId = directory.roles.find((role: { name: string }) => role.name === 'Lectura de inventario').id
    expect((await call('grants', { roleId, permissionId: 'inventory.read', granted: true }, token)).status).toBe(201)
    expect((await call('users', { ...roleLogin, roleId, branchId: first.id }, token)).status).toBe(201)
    const staff = (await call('login', roleLogin)).token
    expect((await call('inventory', { action: 'snapshot', branchId: first.id }, staff)).status).toBe(200)
    expect((await call('inventory', { action: 'snapshot', branchId: second.id }, staff)).status).toBe(403)
    expect((await call('inventory', { action: 'issue', stockId, reasonId: 'gift', quantity: 1 }, staff)).status).toBe(403)
  }, 240_000)
})
