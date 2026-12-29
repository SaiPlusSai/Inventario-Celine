import { BrowserWindow, dialog, nativeImage } from 'electron'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, stat, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { LocalAccess } from './local-access'

const failure = (message: string, status = 400) => ({ ok: false as const, status, message })
const success = <T>(data: T) => ({ ok: true as const, data })
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i

export class InventoryPhotos {
  constructor(private readonly root: string, private readonly access: LocalAccess) {}

  async request(window: BrowserWindow, operation: string, input: unknown) {
    if (!input || typeof input !== 'object') return failure('Solicitud de fotografía inválida.')
    if (operation === 'inventoryPhotoRead') {
      if (!('photoId' in input) || typeof input.photoId !== 'string' || !uuid.test(input.photoId)) {
        return failure('Fotografía inválida.')
      }
      const photoId = input.photoId
      const result = await this.access.request('inventory', { action: 'photoRead', photoId })
      if (!result.ok) return result
      const photo = result.data as { relativePath?: string }
      if (photo.relativePath !== photoId + '.jpg') return failure('Ruta de fotografía inválida.')
      try {
        const path = join(this.root, photo.relativePath)
        if ((await stat(path)).size > 6 * 1024 * 1024) return success({ src: null })
        const buffer = await readFile(path)
        return success({ src: 'data:image/jpeg;base64,' + buffer.toString('base64') })
      } catch { return success({ src: null }) }
    }

    if (!('productId' in input) || typeof input.productId !== 'string' || !uuid.test(input.productId)) {
      return failure('Producto inválido.')
    }
    const session = await this.access.request('session', undefined)
    if (!session.ok) return session
    const who = session.data as { permissions: string[] } | null
    if (!who?.permissions.includes('inventory.catalog.manage')) return failure('Tu rol no permite añadir fotografías.', 403)
    const { canceled, filePaths } = await dialog.showOpenDialog(window, {
      title: 'Seleccionar fotografía', properties: ['openFile'],
      filters: [{ name: 'Imágenes', extensions: ['png', 'jpg', 'jpeg', 'webp'] }],
    })
    if (canceled || !filePaths.length) return success({ saved: false })
    try {
      const path = filePaths[0]
      if ((await stat(path)).size > 12 * 1024 * 1024) return failure('La imagen supera el máximo de 12 MB.')
      const image = nativeImage.createFromPath(path)
      if (image.isEmpty()) return failure('El archivo no se pudo leer como imagen.')
      const { width, height } = image.getSize()
      const resized = Math.max(width, height) > 1200
        ? image.resize(width >= height ? { width: 1200 } : { height: 1200 }) : image
      const photoId = randomUUID()
      const stored = join(this.root, photoId + '.jpg')
      await mkdir(this.root, { recursive: true })
      await writeFile(stored, resized.toJPEG(85), { flag: 'wx' })
      const response = await this.access.request('inventory', { action: 'photoAdd', productId: input.productId, photoId })
      if (!response.ok && response.status < 500) await unlink(stored)
      return response
    } catch { return failure('No se pudo guardar la fotografía.', 500) }
  }
}
