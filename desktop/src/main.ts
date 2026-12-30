import { app, BrowserWindow, ipcMain, session } from 'electron'
import { appendFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseEnv } from 'node:util'
import { pathToFileURL } from 'node:url'
import { randomBytes } from 'node:crypto'
import { readApiPort, readDatabaseUrl } from '@seline/backend/config'
import type { startLocalApi } from '@seline/backend'
import { accessChannel, statusChannel, type ServiceStatus } from './contract'
import { LocalAccess } from './local-access'
import { InventoryPhotos } from './inventory-photos'

const rendererFile = join(app.getAppPath(), 'frontend', 'dist', 'index.html')
const rendererUrl = pathToFileURL(rendererFile).href
let mainWindow: BrowserWindow | null = null
type LocalApi = Awaited<ReturnType<typeof startLocalApi>>
type ApiStartup = LocalApi | { message: string }
let backend: Promise<ApiStartup> | undefined
let closing = false
const transportKey = randomBytes(32).toString('base64url')
const access = new LocalAccess(transportKey, ensureBackend)

function logStartup(message: string) {
  console.info(`[Seline] ${message}`)
  try {
    appendFileSync(join(app.getPath('logs'), 'startup.log'), `${new Date().toISOString()} ${message}\n`)
  } catch {
    console.warn('[Seline] No se pudo escribir el registro de inicio.')
  }
}

function startupFailure(message: string): ApiStartup {
  logStartup(message)
  return { message }
}

async function launchBackend(): Promise<ApiStartup> {
  const envFile = app.isPackaged ? join(app.getPath('userData'), '.env') : join(app.getAppPath(), 'backend', '.env')
  let fileEnv: ReturnType<typeof parseEnv> = {}
  try {
    fileEnv = parseEnv(readFileSync(envFile, 'utf8'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      return startupFailure('No se pudo leer el archivo .env de Seline. Revisa sus permisos y formato.')
    }
  }
  const databaseUrl = (process.env.DATABASE_URL ?? fileEnv.DATABASE_URL)?.trim()
  if (!databaseUrl) {
    const location = app.isPackaged ? 'el archivo .env de la carpeta de datos de Seline' : 'backend/.env'
    return startupFailure(`Falta DATABASE_URL. Configura la conexión de Supabase en ${location}.`)
  }
  let port: number
  try {
    port = readApiPort(process.env.SELINE_API_PORT ?? fileEnv.SELINE_API_PORT)
  } catch {
    return startupFailure('SELINE_API_PORT debe ser un entero entre 0 y 65535.')
  }
  try {
    readDatabaseUrl(databaseUrl)
  } catch {
    return startupFailure('DATABASE_URL debe contener una URI válida de PostgreSQL.')
  }
  try {
    const { startLocalApi } = await import('@seline/backend')
    const api = await startLocalApi(port, { transportKey, databaseUrl })
    logStartup(`NestJS en escucha en ${api.origin}.`)
    return api
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code === 'EADDRINUSE') return startupFailure(`El puerto local ${port} está ocupado. Libéralo o configura SELINE_API_PORT=0.`)
    if (code === 'EACCES') return startupFailure('El sistema denegó el puerto de NestJS. Configura SELINE_API_PORT=0.')
    return startupFailure('No se pudo iniciar NestJS. Revisa la instalación y la compilación de Seline.')
  }
}

function ensureBackend(): Promise<ApiStartup> {
  if (closing && !backend) return Promise.resolve({ message: 'Seline se está cerrando.' })
  backend ??= launchBackend().then(result => {
    if ('message' in result) backend = undefined
    return result
  })
  return backend
}

async function queryStatus(): Promise<ServiceStatus> {
  const result = await access.request('state', undefined)
  return result.ok ? { state: 'ready' } : { state: 'unavailable', message: result.message }
}

async function run() {
  await app.whenReady()
  // This authenticated, read-only request checks both the local server and the configured database.
  let firstAccess: ReturnType<typeof access.request> | undefined = access.request('state', undefined).then(result => {
    if (result.ok) logStartup('PostgreSQL respondió a la consulta de acceso.')
    else if (backend) logStartup(result.message)
    return result
  })
  if (closing) return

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
    if (operation === 'state' && input === undefined && firstAccess) {
      const result = firstAccess
      firstAccess = undefined
      return result
    }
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
  void access.close().finally(() => backend?.then(api => 'close' in api ? api.close() : undefined))
    .catch(() => logStartup('No se pudo cerrar NestJS correctamente.')).finally(() => app.quit())
})

void run().catch(() => {
  logStartup('No se pudo abrir la interfaz de Seline.')
  app.quit()
})
