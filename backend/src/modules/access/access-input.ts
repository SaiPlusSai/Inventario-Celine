import { z } from 'zod'

const name = z.string().trim().min(1).max(80)
const id = z.string().min(1).max(128)
const username = z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9._-]{2,63}$/)
const newPassword = z.string().min(12).max(128)
const permissionId = z.string().trim().regex(/^[a-z][a-z0-9]*(?:\.[a-z][a-z0-9]*)+$/).max(128)

export const accessInputs = {
  login: z.strictObject({ username, password: z.string().min(1).max(128) }),
  setup: z.strictObject({
    username, password: newPassword,
    branches: z.array(name).max(2)
      .refine(values => new Set(values.map(value => value.toLowerCase())).size === values.length),
  }),
  branch: z.strictObject({ branchId: id }),
  createUser: z.strictObject({ username, password: newPassword, roleId: id, branchId: id }),
  updateUser: z.strictObject({
    id, roleId: id.optional(), branchId: id.optional(),
    enabled: z.boolean().optional(), password: newPassword.optional(),
  }).refine(({ roleId, branchId, enabled, password }) =>
    roleId !== undefined || branchId !== undefined || enabled !== undefined || password !== undefined),
  createRole: z.strictObject({ name }),
  createPermission: z.strictObject({ permissionId }),
  grant: z.strictObject({ roleId: id, permissionId, granted: z.boolean() }),
} as const
