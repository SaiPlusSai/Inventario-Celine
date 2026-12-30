import { BadRequestException, ConflictException, ForbiddenException, HttpException, Inject, Injectable,
  NotFoundException, OnModuleDestroy, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import type { Prisma, PrismaClient } from '@prisma/client'
import type { z } from 'zod'
import { createDatabase } from '../../infrastructure/database'
import type { accessInputs } from './access-input'
import { digestSecret, hashPassword, localSecret, verifyPassword } from './credentials'
import { inventoryPermissions } from '../inventory/inventory-input'

type Input<T extends keyof typeof accessInputs> = z.infer<(typeof accessInputs)[T]>
export const accessConfig = Symbol('accessConfig')
export type AccessConfig = { transportKey?: string; databaseUrl?: string; onQueryDuration?: (ms: number) => void }
export const administratorRole = 'general-administrator'
const controls = ['access.users.manage', 'access.roles.manage', 'access.permissions.manage']
const idleMs = 30 * 60 * 1000
const identitySelect = {
  id: true, username: true, enabled: true, branchId: true, roleId: true,
  role: { select: { name: true, grants: { select: { permissionId: true } } } },
} satisfies Prisma.OperatorSelect
type Operator = Prisma.OperatorGetPayload<{ select: typeof identitySelect }>

@Injectable()
export class AccessService implements OnModuleDestroy {
  private readonly client?: PrismaClient
  private attempts: number[] = []
  private passwordBusy = false

  constructor(@Inject(accessConfig) config: AccessConfig) {
    if (config.databaseUrl) this.client = createDatabase(config.databaseUrl, config.onQueryDuration)
  }

  async onModuleDestroy() {
    await this.client?.$disconnect()
  }

  get db() {
    if (!this.client) throw new ServiceUnavailableException('Configura PostgreSQL para habilitar el acceso local.')
    return this.client
  }

  private async passwordJob<T>(work: () => Promise<T>) {
    if (this.passwordBusy) throw new HttpException('Hay una validación en curso. Vuelve a intentarlo.', 429)
    this.passwordBusy = true
    try {
      return await work()
    } finally {
      this.passwordBusy = false
    }
  }

  async status() {
    if (!this.client) return { configured: false, needsSetup: false, branchCount: 0 }
    const administrator = await this.db.role.findUnique({ where: { id: administratorRole }, select: { id: true } })
    return { configured: true, needsSetup: !administrator, branchCount: administrator ? 0 : await this.db.branch.count() }
  }

  async bootstrap(input: Input<'setup'>) {
    if (!this.client) throw new ServiceUnavailableException('Configura PostgreSQL para habilitar el acceso local.')
    if (!(await this.status()).needsSetup) {
      throw new ConflictException('La instalación ya tiene un administrador.')
    }
    const passwordHash = await this.passwordJob(() => hashPassword(input.password))
    await this.db.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(41294, 4)`
      if (await tx.role.findUnique({ where: { id: administratorRole } })) {
        throw new ConflictException('La instalación ya tiene un administrador.')
      }
      const existing = await tx.branch.count()
      if (existing > 2 || existing + input.branches.length !== 2) {
        throw new BadRequestException('Completa los nombres necesarios para configurar dos sucursales.')
      }
      for (const name of input.branches) {
        if (await tx.branch.findFirst({ where: { name: { equals: name, mode: 'insensitive' } } })) {
          throw new BadRequestException('Los nombres de las sucursales deben ser distintos.')
        }
        await tx.branch.create({ data: { id: randomUUID(), name } })
      }
      await tx.role.create({
        data: {
          id: administratorRole, name: 'Administrador general',
          grants: { create: [...controls, ...inventoryPermissions].map(permissionId => ({ permissionId })) },
        },
      })
      await tx.operator.create({
        data: { id: randomUUID(), username: input.username, passwordHash, roleId: administratorRole },
      })
    })
    return { ready: true }
  }

  async login(input: Input<'login'>) {
    const now = Date.now()
    this.attempts = this.attempts.filter(time => time > now - 60_000)
    if (this.attempts.length >= 5) throw new HttpException('Demasiados intentos. Espera un minuto.', 429)
    return this.passwordJob(async () => {
      this.attempts.push(now)
      const operator = await this.db.operator.findUnique({
        where: { username: input.username }, select: { ...identitySelect, passwordHash: true },
      })
      const verified = await verifyPassword(input.password, operator?.passwordHash)
      if (!operator?.enabled || !verified) throw new UnauthorizedException('Usuario o contraseña incorrectos.')
      const token = localSecret()
      const activeBranchId = operator.roleId === administratorRole ? null : operator.branchId
      const expiresAt = new Date(Date.now() + idleMs)
      await this.db.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM "Operator" WHERE id = ${operator.id} FOR UPDATE`
        const current = await tx.operator.findUniqueOrThrow({ where: { id: operator.id }, select: {
          enabled: true, passwordHash: true, roleId: true, branchId: true,
        } })
        if (!current.enabled || current.passwordHash !== operator.passwordHash || current.roleId !== operator.roleId
          || current.branchId !== operator.branchId) throw new UnauthorizedException('Vuelve a iniciar sesión.')
        await tx.localSession.deleteMany({ where: { expiresAt: { lte: new Date() } } })
        await tx.localSession.create({
          data: { digest: digestSecret(token), operatorId: operator.id, activeBranchId, expiresAt },
        })
      })
      return { token, session: { ...await this.view(operator, activeBranchId), expiresAt } }
    })
  }

  private async view(operator: Operator, selected: string | null) {
    const branches = await this.visibleBranches(operator)
    return this.sessionView(operator, branches, selected)
  }

  private async visibleBranches(operator: Operator) {
    return operator.roleId === administratorRole
      ? await this.db.branch.findMany({ orderBy: [{ name: 'asc' }, { id: 'asc' }], select: { id: true, name: true } })
      : operator.branchId
        ? await this.db.branch.findMany({ where: { id: operator.branchId }, select: { id: true, name: true } })
        : []
  }

  private sessionView(operator: Operator, branches: { id: string; name: string }[], selected: string | null) {
    return {
      username: operator.username,
      role: operator.role.name,
      permissions: operator.role.grants.map(grant => grant.permissionId),
      branches,
      activeBranchId: branches.some(branch => branch.id === selected) ? selected : null,
    }
  }

  private sessionDigest(authorization: string | undefined) {
    if (!authorization?.match(/^Bearer [a-zA-Z0-9_-]{43}$/)) throw new UnauthorizedException('Inicia sesión.')
    return digestSecret(authorization.slice(7))
  }

  async identity(authorization: string | undefined, permission?: string, touch = true) {
    const digest = this.sessionDigest(authorization)
    const now = new Date()
    const [stored] = await this.db.$queryRaw<{ expiresAt: Date; activeBranchId: string | null; operator: Operator }[]>`
      SELECT s."expiresAt", s."activeBranchId", jsonb_build_object(
        'id', u.id, 'username', u.username, 'enabled', u.enabled, 'branchId', u."branchId", 'roleId', u."roleId",
        'role', jsonb_build_object('name', r.name, 'grants', COALESCE((
          SELECT jsonb_agg(jsonb_build_object('permissionId', g."permissionId"))
          FROM "RolePermission" g WHERE g."roleId" = r.id
        ), '[]'::jsonb))
      ) AS operator
      FROM "LocalSession" s
      JOIN "Operator" u ON u.id = s."operatorId"
      JOIN "Role" r ON r.id = u."roleId"
      WHERE s.digest = ${digest}
    `
    if (!stored || stored.expiresAt <= now || !stored.operator.enabled || !stored.operator.username) {
      throw new UnauthorizedException('La sesión terminó. Inicia sesión de nuevo.')
    }
    const expiresAt = touch ? new Date(now.getTime() + idleMs) : stored.expiresAt
    if (touch) {
      const updated = await this.db.localSession.updateMany({
        where: { digest, expiresAt: { gt: now } }, data: { expiresAt },
      })
      if (updated.count !== 1) throw new UnauthorizedException('La sesión terminó. Inicia sesión de nuevo.')
    }
    const operator = stored.operator
    if (permission && !operator.role.grants.some(grant => grant.permissionId === permission)) {
      throw new ForbiddenException('Tu rol no tiene permiso para esta operación.')
    }
    const selected = operator.roleId === administratorRole ? stored.activeBranchId : operator.branchId
    return { digest, operator, selected, expiresAt }
  }

  async session(authorization: string | undefined) {
    const { operator, selected, expiresAt } = await this.identity(authorization, undefined, false)
    return { ...await this.view(operator, selected), expiresAt }
  }

  async logout(authorization: string | undefined) {
    const digest = this.sessionDigest(authorization)
    await this.db.localSession.deleteMany({ where: { digest } })
    return { closed: true }
  }

  private assertScope(operator: Operator, branchId: string) {
    if (operator.roleId !== administratorRole && operator.branchId !== branchId) {
      throw new ForbiddenException('No tienes acceso a esta sucursal.')
    }
  }

  async selectBranch(authorization: string | undefined, branchId: string) {
    const { digest, operator } = await this.identity(authorization, undefined, false)
    this.assertScope(operator, branchId)
    const branches = await this.visibleBranches(operator)
    if (!branches.some(branch => branch.id === branchId)) throw new NotFoundException('No se encontró la sucursal.')
    const now = new Date()
    const expiresAt = new Date(now.getTime() + idleMs)
    const updated = await this.db.localSession.updateMany({
      where: { digest, expiresAt: { gt: now } }, data: { activeBranchId: branchId, expiresAt },
    })
    if (updated.count !== 1) throw new UnauthorizedException('La sesión terminó.')
    return { ...this.sessionView(operator, branches, branchId), expiresAt }
  }

  async currentBranch(authorization: string | undefined, branchId: string) {
    const { operator, selected } = await this.identity(authorization)
    this.assertScope(operator, branchId)
    if (selected !== branchId) throw new ForbiddenException('Selecciona esa sucursal antes de continuar.')
    const branch = await this.db.branch.findUnique({ where: { id: branchId }, select: { id: true, name: true } })
    if (!branch) throw new NotFoundException('No se encontró la sucursal.')
    return branch
  }

  private assertDelegation(operator: Operator, role: { id: string; grants: { permissionId: string }[] }) {
    if (role.id === administratorRole) throw new ForbiddenException('El rol inicial es reservado.')
    const held = new Set(operator.role.grants.map(grant => grant.permissionId))
    if (operator.roleId !== administratorRole && role.grants.some(grant => !held.has(grant.permissionId))) {
      throw new ForbiddenException('No puedes delegar permisos que no tienes.')
    }
  }

  async adminData(authorization: string | undefined) {
    const { operator } = await this.identity(authorization)
    const view = await this.view(operator, null)
    const can = (permission: string) => view.permissions.includes(permission)
    if (!controls.some(can)) throw new ForbiddenException('Tu rol no permite administrar el acceso.')
    const users = can(controls[0]) ? await this.db.operator.findMany({
      where: {
        username: { not: null },
        ...(operator.roleId === administratorRole ? {} : { branchId: operator.branchId ?? '__none__' }),
      },
      select: { id: true, username: true, enabled: true, roleId: true, branchId: true },
      orderBy: { username: 'asc' },
    }) : []
    const roles = can(controls[0]) || can(controls[1]) ? await this.db.role.findMany({
      orderBy: { name: 'asc' }, select: { id: true, name: true, grants: { select: { permissionId: true } } },
    }) : []
    const permissions = can(controls[1]) || can(controls[2]) ? await this.db.permission.findMany({
      orderBy: { id: 'asc' }, select: { id: true },
    }) : []
    return { users, roles, permissions, branches: view.branches }
  }

  async createUser(authorization: string | undefined, input: Input<'createUser'>) {
    const { operator } = await this.identity(authorization, controls[0])
    this.assertScope(operator, input.branchId)
    const role = await this.db.role.findUniqueOrThrow({ where: { id: input.roleId }, include: { grants: true } })
    this.assertDelegation(operator, role)
    const { password, ...account } = input
    const passwordHash = await this.passwordJob(() => hashPassword(password))
    await this.db.operator.create({ data: { ...account, id: randomUUID(), passwordHash } })
    return { saved: true }
  }

  async updateUser(authorization: string | undefined, input: Input<'updateUser'>) {
    const { operator } = await this.identity(authorization, controls[0])
    const target = await this.db.operator.findUniqueOrThrow({ where: { id: input.id }, select: identitySelect })
    if (!target.username || !target.branchId || target.id === operator.id) {
      throw new ForbiddenException('Esta cuenta no se puede modificar desde aquí.')
    }
    this.assertScope(operator, target.branchId)
    const branchId = input.branchId ?? target.branchId
    this.assertScope(operator, branchId)
    this.assertDelegation(operator, { ...target.role, id: target.roleId })
    const role = await this.db.role.findUniqueOrThrow({
      where: { id: input.roleId ?? target.roleId }, include: { grants: true },
    })
    this.assertDelegation(operator, role)
    const password = input.password
    const passwordHash = password ? await this.passwordJob(() => hashPassword(password)) : undefined
    await this.db.$transaction(async tx => {
      await tx.operator.update({
        where: { id: input.id }, data: { branchId, roleId: role.id, enabled: input.enabled, passwordHash },
      })
      if (passwordHash || input.enabled === false) await tx.localSession.deleteMany({ where: { operatorId: input.id } })
    })
    return { saved: true }
  }

  async createRole(authorization: string | undefined, name: string) {
    await this.identity(authorization, controls[1])
    await this.db.role.create({ data: { id: randomUUID(), name } })
    return { saved: true }
  }

  async createPermission(authorization: string | undefined, id: string) {
    await this.identity(authorization, controls[2])
    await this.db.permission.create({ data: { id } })
    return { saved: true }
  }

  async grant(authorization: string | undefined, input: Input<'grant'>) {
    const { operator } = await this.identity(authorization, controls[1])
    if (input.roleId === administratorRole && (controls.includes(input.permissionId) || operator.roleId !== administratorRole)) {
      throw new ForbiddenException('Los permisos de administración inicial están protegidos.')
    }
    const role = await this.db.role.findUniqueOrThrow({ where: { id: input.roleId }, include: { grants: true } })
    if (role.id !== administratorRole) this.assertDelegation(operator, role)
    if (operator.roleId !== administratorRole && !operator.role.grants.some(grant => grant.permissionId === input.permissionId)) {
      throw new ForbiddenException('No puedes delegar permisos que no tienes.')
    }
    const { roleId, permissionId } = input
    await this.db.permission.findUniqueOrThrow({ where: { id: permissionId } })
    if (input.granted) {
      await this.db.rolePermission.upsert({
        where: { roleId_permissionId: { roleId, permissionId } },
        create: { roleId, permissionId }, update: {},
      })
    } else {
      await this.db.rolePermission.deleteMany({ where: { roleId, permissionId } })
    }
    return { saved: true }
  }
}
