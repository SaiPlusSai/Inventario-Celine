import { _electron as electron, expect, test } from '@playwright/test'
import { randomBytes } from 'node:crypto'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { isolatedInventoryDatabase } from '../../backend/tests/inventory-db-fixture'
import { captureAtDesktopSizes } from './visual-evidence'

const connection = process.env.SELINE_INVENTORY_TEST_DATABASE_URL

test('registra una prenda con fotografía y consulta su entrada en Inventario y Movimientos', async () => {
  test.skip(!connection, 'Configura el PostgreSQL autorizado para pruebas de inventario.')
  test.setTimeout(180_000)
  const info = test.info()
  const database = await isolatedInventoryDatabase(connection!)
  const profile = await mkdtemp(join(tmpdir(), 'celine-inventory-'))
  if (!resolve(profile).startsWith(join(tmpdir(), 'celine-inventory-'))) throw new Error('Perfil inesperado.')
  const photo = join(profile, 'fixture.png')
  const password = randomBytes(24).toString('base64url')
  try {
    const app = await electron.launch({
      args: [resolve(__dirname, '../..'), '--user-data-dir=' + profile],
      env: { ...process.env, DATABASE_URL: database.url, SELINE_API_PORT: '0' },
    })
    try {
      const page = await app.firstWindow()
      await page.getByRole('textbox', { name: 'Usuario', exact: true }).fill('admin.inventario')
      await page.getByLabel('Contraseña', { exact: true }).fill(password)
      await page.getByLabel('Primera sucursal').fill('Centro')
      await page.getByLabel('Segunda sucursal').fill('Norte')
      await page.getByRole('button', { name: 'Crear administrador' }).click()
      await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible({ timeout: 20000 })
      await page.getByRole('textbox', { name: 'Usuario', exact: true }).fill('admin.inventario')
      await page.getByLabel('Contraseña', { exact: true }).fill(password)
      await page.getByRole('button', { name: 'Iniciar sesión' }).click()
      await page.getByLabel('Sucursal activa').selectOption({ label: 'Centro' })
      await expect(page.getByText('Servicio local disponible')).toBeVisible()
      await captureAtDesktopSizes(page, info, 'panel')
      await page.getByRole('link', { name: 'Acerca del sistema' }).click()
      await expect(page.getByRole('heading', { name: 'Acerca del sistema' })).toBeVisible()
      await captureAtDesktopSizes(page, info, 'acerca')
      await page.getByRole('link', { name: 'Productos', exact: true }).click()
      await expect(page.getByText('No hay productos que coincidan con los filtros.')).toBeVisible()
      await captureAtDesktopSizes(page, info, 'productos-vacio')
      await page.getByRole('button', { name: 'Categorías, marcas y motivos' }).click()
      await page.getByLabel('Nombre de categoría').fill('Blusas')
      await page.getByRole('button', { name: 'Guardar categoría' }).click()
      await expect(page.getByText('Cambios guardados.')).toBeVisible({ timeout: 20000 })
      await captureAtDesktopSizes(page, info, 'catalogos-auxiliares')
      await page.getByRole('button', { name: 'Nuevo producto' }).click()
      await captureAtDesktopSizes(page, info, 'crear-producto')
      await page.getByLabel('Código comercial').fill('BL-005')
      await page.getByLabel('Nombre', { exact: true }).fill('Blusa Ada')
      const editor = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Nuevo producto', exact: true }) })
      await editor.getByRole('combobox', { name: /Categoría/ }).selectOption({ label: 'Blusas' })
      await page.getByLabel('Precio de venta', { exact: true }).fill('12.25')
      await page.getByLabel('Color 1').fill('Rosa')
      await page.getByLabel('Talla 1').fill('M')
      await page.getByRole('button', { name: 'Guardar producto' }).click()
      await expect(page.getByRole('button', { name: 'Añadir fotografía' })).toBeVisible({ timeout: 20000 })
      await expect(page.getByLabel('Color 1')).toHaveValue('Rosa')
      await expect(page.getByLabel('Talla 1')).toHaveValue('M')

      const generated = await page.evaluate(() => {
        const canvas = document.createElement('canvas')
        canvas.height = 12
        canvas.width = 12
        const context = canvas.getContext('2d')
        if (context) { context.fillStyle = '#dc6b94'; context.fillRect(0, 0, 12, 12) }
        return canvas.toDataURL('image/png').split(',')[1]
      })
      await writeFile(photo, Buffer.from(generated, 'base64'))
      await app.evaluate(({ dialog }, file) => {
        dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [file] })
      }, photo)
      await page.getByRole('button', { name: 'Añadir fotografía' }).click()
      await expect(page.getByText('Fotografía guardada.')).toBeVisible({ timeout: 20000 })
      await expect(page.locator('.photo-strip img')).toHaveJSProperty('naturalWidth', 12)
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.screenshot({ path: info.outputPath('productos.png'), fullPage: true })
      await captureAtDesktopSizes(page, info, 'editar-producto')
      await page.getByRole('button', { name: 'Cerrar formulario' }).click()
      await captureAtDesktopSizes(page, info, 'productos')
      const productDetails = page.getByRole('button', { name: 'Ver Blusa Ada' })
      await productDetails.click()
      await expect(page.getByRole('dialog', { name: 'Blusa Ada' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Cerrar detalle' })).toBeFocused()
      await captureAtDesktopSizes(page, info, 'detalle-producto')
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(productDetails).toBeFocused()

      await page.getByRole('link', { name: 'Inventario', exact: true }).click()
      await page.getByRole('button', { name: 'Aumentar stock', exact: true }).click()
      await page.getByRole('combobox', { name: /Variante/ }).selectOption({ label: 'Blusa Ada · Rosa / M' })
      await page.getByLabel('Cantidad', { exact: true }).fill('4')
      await page.getByRole('combobox', { name: /Motivo/ }).selectOption({ label: 'Compra de mercadería' })
      await page.getByLabel('Costo de adquisición por unidad').fill('3.25')
      await page.getByRole('button', { name: 'Confirmar movimiento' }).click()
      await expect(page.getByText('Cambios guardados.')).toBeVisible({ timeout: 20000 })
      await expect(page.getByRole('cell', { name: '4', exact: true })).toBeVisible()
      await expect(page.getByLabel('Cantidad', { exact: true })).toHaveValue('')
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.screenshot({ path: info.outputPath('inventario.png'), fullPage: true })
      await captureAtDesktopSizes(page, info, 'entrada-stock')
      await page.getByRole('button', { name: 'Cerrar operación' }).click()
      await captureAtDesktopSizes(page, info, 'inventario')
      await page.getByRole('button', { name: 'Reducir stock' }).click()
      await expect(page.getByRole('heading', { name: 'Reducir stock' })).toBeVisible()
      await captureAtDesktopSizes(page, info, 'salida-stock')
      await page.getByRole('link', { name: 'Movimientos', exact: true }).click()
      await expect(page.getByRole('cell', { name: 'Compra de mercadería' })).toBeVisible()
      await captureAtDesktopSizes(page, info, 'movimientos')
      const movementDetails = page.getByRole('button', { name: /Detalle del movimiento/ })
      await movementDetails.click()
      await expect(page.getByText(/4 unidades a 3.25/)).toBeVisible()
      await page.screenshot({ path: info.outputPath('movimientos.png'), fullPage: true })
      await captureAtDesktopSizes(page, info, 'detalle-movimiento')
      await page.getByRole('button', { name: 'Revertir movimiento' }).click()
      await expect(page.getByRole('button', { name: 'Confirmar reversión' })).toBeVisible()
      await captureAtDesktopSizes(page, info, 'reversion')
      await page.getByRole('button', { name: 'Cerrar movimiento' }).click()
      await expect(movementDetails).toBeFocused()
    } finally { await app.close() }
  } finally {
    await database.drop()
    await rm(profile, { recursive: true, force: true })
  }
})
