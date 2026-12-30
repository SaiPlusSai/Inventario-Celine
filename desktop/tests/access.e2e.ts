import { _electron as electron, expect, test } from '@playwright/test'
import { resolve } from 'node:path'
import { isolatedAccessDatabase } from '../../backend/tests/access-db-fixture'
import { captureAtDesktopSizes } from './visual-evidence'

const connection = process.env.SELINE_ACCESS_TEST_DATABASE_URL
const appRoot = process.env.SELINE_TEST_APP_ARCHIVE ?? resolve(__dirname, '../..')

test('configura el acceso, administra un usuario, cambia sucursal y cambia de cuenta sin Internet', async () => {
  const testInfo = test.info()
  test.skip(!connection, 'Configura SELINE_ACCESS_TEST_DATABASE_URL para probar el acceso local.')
  test.setTimeout(90_000)
  const DATABASE_URL = isolatedAccessDatabase(connection!)
  const app = await electron.launch({
    args: [appRoot], env: { ...process.env, DATABASE_URL, SELINE_API_PORT: '0' },
  })
  try {
    const page = await app.firstWindow()
    await app.context().setOffline(true)
    await expect(page.getByRole('heading', { name: 'Configurar acceso' })).toBeVisible()
    await captureAtDesktopSizes(page, testInfo, 'configuracion')
    await page.getByRole('textbox', { name: 'Usuario', exact: true }).focus()
    await page.keyboard.type('admin.local')
    await page.keyboard.press('Tab')
    await expect(page.getByLabel('Contraseña', { exact: true })).toBeFocused()
    await page.getByLabel('Contraseña', { exact: true }).fill('Frase local de prueba 34')
    await page.getByLabel('Primera sucursal').fill('Centro')
    await page.getByLabel('Segunda sucursal').fill('Norte')
    await page.getByRole('button', { name: 'Crear administrador' }).click()

    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible()
    await expect(page.locator('.access-photo img')).toHaveJSProperty('complete', true)
    await expect(page.locator('.access-photo')).toHaveAttribute('data-photo', 'ready')
    await expect(page.locator('.access-photo img')).toHaveCSS('object-fit', 'cover')
    expect(await page.locator('.access-photo img').evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    expect(await page.locator('.access-mark img').evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    await page.screenshot({ path: testInfo.outputPath('login.png') })
    await captureAtDesktopSizes(page, testInfo, 'acceso')
    await page.locator('.access-photo img').dispatchEvent('error')
    await expect(page.locator('.access-photo-fallback')).toBeVisible()
    await expect(page.locator('.access-photo img')).toHaveCount(0)
    await page.screenshot({ path: testInfo.outputPath('login-fallback.png') })
    await page.reload()
    await expect(page.locator('.access-photo')).toHaveAttribute('data-photo', 'ready')
    await page.getByRole('textbox', { name: 'Usuario', exact: true }).fill('admin.local')
    await page.getByLabel('Contraseña', { exact: true }).fill('Frase local de prueba 34')
    await page.getByRole('button', { name: 'Iniciar sesión' }).click()

    const selector = page.getByLabel('Sucursal activa')
    await expect(selector).toBeEnabled()
    await expect(selector).toHaveValue('')
    await selector.selectOption({ label: 'Norte' })
    await expect(selector.locator('option:checked')).toHaveText('Norte')
    await page.getByRole('link', { name: 'Administración de acceso' }).click()
    await expect(page.getByRole('table', { name: 'Cuentas locales' })).toBeVisible()
    await page.getByRole('button', { name: 'Roles', exact: true }).click()
    await captureAtDesktopSizes(page, testInfo, 'roles')
    await page.getByLabel('Nombre del rol').fill('Operación')
    await page.getByRole('button', { name: 'Crear rol' }).click()
    await expect(page.getByText('Cambios guardados.')).toBeVisible()
    await page.getByRole('button', { name: 'Usuarios', exact: true }).click()
    const create = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Crear usuario' }) })
    await create.getByLabel('Usuario', { exact: true }).fill('operadora')
    await create.getByLabel('Contraseña', { exact: true }).fill('Otra frase de prueba 56')
    await create.getByRole('combobox', { name: 'Rol', exact: true }).selectOption({ label: 'Operación' })
    await create.getByRole('combobox', { name: 'Sucursal', exact: true }).selectOption({ label: 'Centro' })
    await create.getByRole('button', { name: 'Crear usuario', exact: true }).click()
    await expect(page.getByRole('cell', { name: 'operadora', exact: true })).toBeVisible()
    await page.getByLabel('Buscar usuario').fill('operadora')
    await expect(page.getByRole('cell', { name: 'admin.local' })).toHaveCount(0)
    await page.getByLabel('Buscar usuario').clear()
    await page.screenshot({ path: testInfo.outputPath('usuarios.png') })
    await captureAtDesktopSizes(page, testInfo, 'usuarios')
    await page.getByRole('button', { name: 'Permisos', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Permisos registrados' })).toBeVisible()
    await captureAtDesktopSizes(page, testInfo, 'permisos')

    const profile = page.getByRole('button', { name: 'Menú de perfil de admin.local' })
    await profile.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menuitem', { name: 'Cerrar sesión' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(profile).toBeFocused()
    await profile.click()
    await expect(page.getByText('Administrador general', { exact: true })).toBeVisible()
    await page.getByRole('menuitem', { name: 'Cerrar sesión' }).click()
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible()
    await page.getByRole('textbox', { name: 'Usuario', exact: true }).fill('operadora')
    await page.getByLabel('Contraseña', { exact: true }).fill('Otra frase de prueba 56')
    await page.getByRole('button', { name: 'Iniciar sesión' }).click()
    await expect(selector).toBeDisabled()
    await expect(selector.locator('option:checked')).toHaveText('Centro')
    await expect(page.getByRole('link', { name: 'Administración de acceso' })).toHaveCount(0)
  } finally {
    await app.close()
  }

  const restarted = await electron.launch({
    args: [appRoot], env: { ...process.env, DATABASE_URL, SELINE_API_PORT: '0' },
  })
  try {
    const page = await restarted.firstWindow()
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible()
    await page.getByRole('textbox', { name: 'Usuario', exact: true }).fill('operadora')
    await page.getByLabel('Contraseña', { exact: true }).fill('Otra frase de prueba 56')
    await page.getByRole('button', { name: 'Iniciar sesión' }).click()
    await expect(page.getByLabel('Sucursal activa').locator('option:checked')).toHaveText('Centro')
  } finally {
    await restarted.close()
  }
})
