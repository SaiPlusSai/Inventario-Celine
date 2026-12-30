import type { Session } from '@seline/desktop/contract'

export const userPermission = 'access.users.manage'
export const rolePermission = 'access.roles.manage'
export const createPermission = 'access.permissions.manage'

export function canManage(session?: Session) {
  return Boolean(session?.permissions.some(permission =>
    [userPermission, rolePermission, createPermission].includes(permission),
  ))
}
