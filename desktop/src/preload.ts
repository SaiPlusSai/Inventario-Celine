import { contextBridge, ipcRenderer } from 'electron'
import type { DesktopBridge } from './contract'

if (!process.sandboxed || !process.contextIsolated) {
  throw new Error('El puente de Seline requiere un renderer aislado y con sandbox.')
}

// Sandboxed preload can only require Electron. Keep the channel in sync with the main process.
const bridge: DesktopBridge = {
  getServiceStatus: () => ipcRenderer.invoke('seline:service-status'),
  access: (operation, input) => ipcRenderer.invoke('seline:access', operation, input),
}

contextBridge.exposeInMainWorld('seline', bridge)
