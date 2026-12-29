import { _electron as electron, expect, test } from '@playwright/test'
import { createServer } from 'node:net'
import type { AddressInfo } from 'node:net'
import { resolve } from 'node:path'

const appRoot = resolve(__dirname, '../..')

test('abre el renderer aislado, consulta el backend y cierra la aplicación', async () => {
  const desktop = await electron.launch({ args: [appRoot], env: { ...process.env, DATABASE_URL: '', SELINE_API_PORT: '0' } })
  const exited = new Promise<void>(resolve => desktop.process().once('exit', () => resolve()))
  try {
    const page = await desktop.firstWindow()
    await expect(page.getByRole('status')).toHaveText('Servicio local disponible')
    expect(await page.evaluate(() => typeof Reflect.get(window, 'require'))).toBe('undefined')
    expect(await page.evaluate(() => typeof Reflect.get(window, 'process'))).toBe('undefined')
    await page.screenshot({ path: test.info().outputPath('panel.png') })
    await page.getByRole('link', { name: 'Acerca del sistema' }).click()
    await expect(page.getByRole('heading', { name: 'Acerca del sistema' })).toBeVisible()
    await page.screenshot({ path: test.info().outputPath('acerca.png') })
    await page.getByRole('link', { name: 'Panel de trabajo' }).click()
    await expect(page.getByRole('status')).toHaveText('Servicio local disponible')
  } finally {
    await desktop.close()
  }
  await exited
})

test('informa un fallo real de arranque cuando el puerto está ocupado', async () => {
  const occupied = createServer()
  await new Promise<void>((resolve, reject) => {
    occupied.once('error', reject)
    occupied.listen(0, '127.0.0.1', resolve)
  })
  try {
    const port = (occupied.address() as AddressInfo).port
    const desktop = await electron.launch({ args: [appRoot], env: { ...process.env, DATABASE_URL: '', SELINE_API_PORT: String(port) } })
    try {
      const page = await desktop.firstWindow()
      await expect(page.getByRole('status')).toHaveText('Servicio local no disponible')
      await expect(page.getByRole('button', { name: 'Verificar conexión' })).toBeEnabled()
      await page.screenshot({ path: test.info().outputPath('error.png') })
    } finally {
      await desktop.close()
    }
  } finally {
    await new Promise<void>((resolve, reject) => occupied.close(error => error ? reject(error) : resolve()))
  }
})
