export const statusChannel = 'seline:service-status'
export const accessChannel = 'seline:access'
export type ServiceStatus = { state: 'ready' } | { state: 'unavailable'; message?: string }

export type Branch = { id: string; name: string }
export type AccessState = { configured: boolean; needsSetup: boolean; branchCount: number }
export type Session = {
  username: string
  role: string
  permissions: string[]
  branches: Branch[]
  activeBranchId: string | null
  expiresAt: string
}
export type AdminData = {
  users: { id: string; username: string; enabled: boolean; roleId: string; branchId: string | null }[]
  roles: { id: string; name: string; grants: { permissionId: string }[] }[]
  permissions: { id: string }[]
  branches: Branch[]
}
type Credentials = { username: string; password: string }
type UserInput = Credentials & { roleId: string; branchId: string }
export type AccessOperations = {
  state: { input: undefined; output: AccessState }
  setup: { input: Credentials & { branches: string[] }; output: { ready: boolean } }
  login: { input: Credentials; output: Session }
  session: { input: undefined; output: Session | null }
  logout: { input: undefined; output: { closed: boolean } }
  branch: { input: { branchId: string }; output: Session }
  admin: { input: undefined; output: AdminData }
  createUser: { input: UserInput; output: { saved: boolean } }
  updateUser: { input: Partial<Omit<UserInput, 'username'>> & { id: string; enabled?: boolean }; output: { saved: boolean } }
  createRole: { input: { name: string }; output: { saved: boolean } }
  createPermission: { input: { permissionId: string }; output: { saved: boolean } }
  grant: { input: { roleId: string; permissionId: string; granted: boolean }; output: { saved: boolean } }
  inventory: { input: InventoryInput; output: unknown }
  inventoryPhotoAdd: { input: { productId: string }; output: { saved: boolean } }
  inventoryPhotoRead: { input: { photoId: string }; output: { src: string | null } }
}
export type AccessOperation = keyof AccessOperations
export type AccessResult<T> = { ok: true; data: T } | { ok: false; status: number; message: string }

export interface DesktopBridge {
  getServiceStatus(): Promise<ServiceStatus>
  access?<K extends AccessOperation>(
    operation: K, input: AccessOperations[K]['input'],
  ): Promise<AccessResult<AccessOperations[K]['output']>>
}
import type { InventoryInput } from '@seline/backend/inventory-input'
export type { InventoryInput }

