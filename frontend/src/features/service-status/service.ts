import type { DesktopBridge } from '@seline/desktop/contract'

declare global {
  interface Window { seline?: DesktopBridge }
}

export async function getServiceStatus() {
  const status = await window.seline?.getServiceStatus()
  if (status?.state !== 'ready') throw new Error('Servicio local no disponible.')
  return status
}
