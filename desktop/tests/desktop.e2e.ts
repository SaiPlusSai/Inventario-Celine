import { _electron as electron, expect, test } from '@playwright/test'
import { createServer } from 'node:net'
import type { AddressInfo } from 'node:net'
import { resolve } from 'node:path'
import { captureAtDesktopSizes } from './visual-evidence'

const appRoot = resolve(__dirname, '../..')

test('abre el renderer aislado y avisa si falta la configuración de Supabase', async () => {
  const desktop = await electron.launch({ args: [appRoot], env: { ...process.env, DATABASE_URL: '', SELINE_API_PORT: '0' } })
  const exited = new Promise<void>(resolve => desktop.process().once('exit', () => resolve()))
  try {
    const page = await desktop.firstWindow()
    await expect(page.getByRole('alert')).toContainText('Falta DATABASE_URL')
    expect(await page.evaluate(() => typeof Reflect.get(window, 'require'))).toBe('undefined')
    expect(await page.evaluate(() => typeof Reflect.get(window, 'process'))).toBe('undefined')
    await expect(page.getByRole('button', { name: 'Volver a intentar' })).toBeEnabled()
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
    const desktop = await electron.launch({
      args: [appRoot],
      env: { ...process.env, DATABASE_URL: 'postgresql://example@127.0.0.1/postgres', SELINE_API_PORT: String(port) },
    })
    try {
      const page = await desktop.firstWindow()
      await expect(page.getByRole('alert')).toContainText(`El puerto local ${port} está ocupado`)
      await expect(page.getByRole('button', { name: 'Volver a intentar' })).toBeEnabled()
      await page.screenshot({ path: test.info().outputPath('error.png') })
      await captureAtDesktopSizes(page, test.info(), 'error-acceso')
    } finally {
      await desktop.close()
    }
  } finally {
    await new Promise<void>((resolve, reject) => occupied.close(error => error ? reject(error) : resolve()))
  }
})

test('distingue una base de datos inaccesible de un fallo de NestJS', async () => {
  const endpoint = createServer(socket => socket.destroy())
  await new Promise<void>((resolve, reject) => {
    endpoint.once('error', reject)
    endpoint.listen(0, '127.0.0.1', resolve)
  })
  try {
    const port = (endpoint.address() as AddressInfo).port
    const desktop = await electron.launch({
      args: [appRoot],
      env: { ...process.env, DATABASE_URL: `postgresql://example@127.0.0.1:${port}/postgres`, SELINE_API_PORT: '0' },
    })
    try {
      const page = await desktop.firstWindow()
      await expect(page.getByRole('alert')).toContainText('Supabase')
    } finally {
      await desktop.close()
    }
  } finally {
    await new Promise<void>((resolve, reject) => endpoint.close(error => error ? reject(error) : resolve()))
  }
})
