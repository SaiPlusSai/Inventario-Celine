import { app, BrowserWindow, ipcMain, session } from 'electron'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { loadEnvFile } from 'node:process'
import { pathToFileURL } from 'node:url'
import { randomBytes } from 'node:crypto'
import { readApiPort } from '@seline/backend/config'
import { startLocalApi } from '@seline/backend'
import { accessChannel, statusChannel, type ServiceStatus } from './contract'
import { LocalAccess } from './local-access'
import { InventoryPhotos } from './inventory-photos'

const rendererFile = join(app.getAppPath(), 'frontend', 'dist', 'index.html')
const rendererUrl = pathToFileURL(rendererFile).href
let mainWindow: BrowserWindow | null = null
let backend: Promise<Awaited<ReturnType<typeof startLocalApi>> | null> | undefined
let closing = false
const transportKey = randomBytes(32).toString('base64url')
const access = new LocalAccess(transportKey, async () => (await backend)?.origin)

async function queryStatus(): Promise<ServiceStatus> {
  try {
    const api = await backend
    if (api) {
      const response = await fetch(`${api.origin}/api/health`, {
        signal: AbortSignal.timeout(2500),
        redirect: 'error',
      })
      if (response.ok && (await response.json()).status === 'ok') return { state: 'ready' }
    }
  } catch (error) {
    console.error('Error al consultar el servicio local.', error)
  }
  return { state: 'unavailable' }
}

async function run() {
  await app.whenReady()
  backend = (async () => {
    const envFile = join(app.getAppPath(), 'backend', '.env')
    if (!app.isPackaged && existsSync(envFile)) loadEnvFile(envFile)
    return startLocalApi(readApiPort(process.env.SELINE_API_PORT), { transportKey, databaseUrl: process.env.DATABASE_URL })
  })().catch((error: unknown) => {
    console.error('No se pudo iniciar la API local.', error)
    return null
  })

  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false))
  session.defaultSession.setPermissionCheckHandler(() => false)
  mainWindow = new BrowserWindow({
    width: 1240,
    height: 800,
    minWidth: 770,
    minHeight: 540,
    backgroundColor: '#FFF5F8',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })
  const { webContents } = mainWindow
  const photos = new InventoryPhotos(join(app.getPath('userData'), 'product-photos'), access)
  webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  webContents.on('will-navigate', event => event.preventDefault())
  function checkSender(event: Electron.IpcMainInvokeEvent) {
    const senderFrame = event.senderFrame
    if (
      event.sender !== webContents || !senderFrame ||
      senderFrame !== webContents.mainFrame || senderFrame.url.split('#')[0] !== rendererUrl
    ) throw new Error('Solicitud IPC no autorizada.')
  }
  ipcMain.handle(statusChannel, (event, ...args: unknown[]) => {
    checkSender(event)
    if (args.length !== 0) throw new Error('Solicitud IPC no autorizada.')
    return queryStatus()
  })
  ipcMain.handle(accessChannel, (event, ...args: unknown[]) => {
    checkSender(event)
    if (args.length !== 2) throw new Error('Solicitud IPC no autorizada.')
    const [operation, input] = args
    if ((operation === 'inventoryPhotoAdd' || operation === 'inventoryPhotoRead') && mainWindow) {
      return photos.request(mainWindow, operation, input)
    }
    if (operation === 'inventory' && input && typeof input === 'object' && 'action' in input &&
      (input.action === 'photoAdd' || input.action === 'photoRead')) throw new Error('Operación de fotografía no autorizada.')
    return access.request(args[0], args[1])
  })
  mainWindow.on('closed', () => { mainWindow = null })
  await mainWindow.loadFile(rendererFile)
}

app.on('window-all-closed', () => app.quit())
app.on('before-quit', event => {
  if (closing || !backend) return
  event.preventDefault()
  closing = true
  ipcMain.removeHandler(statusChannel)
  ipcMain.removeHandler(accessChannel)
  void access.close().finally(() => backend?.then(api => api?.close()))
    .catch(console.error).finally(() => app.quit())
})

void run().catch((error: unknown) => {
  console.error('No se pudo abrir Seline.', error)
  app.quit()
})
