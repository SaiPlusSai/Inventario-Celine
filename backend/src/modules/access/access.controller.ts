import { ArgumentsHost, BadRequestException, Body, CanActivate, Catch, Controller, ExecutionContext,
  Get, Headers, HttpCode, Inject, Injectable, Param, Post, Res, UseFilters, UseGuards, type ExceptionFilter } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import type { ZodType } from 'zod'
import { accessInputs } from './access-input'
import { AccessService, accessConfig, type AccessConfig } from './access.service'
import { matchesSecret } from './credentials'

function read<T>(schema: ZodType<T>, body: unknown): T {
  const parsed = schema.safeParse(body)
  if (!parsed.success) throw new BadRequestException('Revisa el formato de los datos.')
  return parsed.data
}

@Injectable()
export class DesktopGuard implements CanActivate {
  constructor(@Inject(accessConfig) private readonly config: AccessConfig) {}

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<{ headers: Record<string, string | undefined> }>()
    return Boolean(this.config.transportKey && matchesSecret(request.headers['x-seline-desktop'], this.config.transportKey))
  }
}

@Catch(Prisma.PrismaClientKnownRequestError, Prisma.PrismaClientInitializationError)
export class AccessDatabaseFilter implements ExceptionFilter {
  catch(error: Prisma.PrismaClientKnownRequestError | Prisma.PrismaClientInitializationError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse()
    const code = error instanceof Prisma.PrismaClientInitializationError ? error.errorCode : error.code
    if (code === 'P2002') return response.status(409).json({ message: 'Ese nombre o código ya existe.' })
    if (code === 'P2025' || code === 'P2003') return response.status(404).json({ message: 'El registro seleccionado no existe.' })
    const messages: Record<string, string> = {
      P1000: 'Supabase rechazó las credenciales de PostgreSQL. Revisa DATABASE_URL.',
      P1001: 'No se pudo contactar con PostgreSQL en Supabase. Revisa la red y el host de DATABASE_URL.',
      P1002: 'PostgreSQL en Supabase tardó demasiado en responder. Vuelve a intentar.',
      P1010: 'PostgreSQL denegó el acceso a la base configurada. Revisa el usuario de DATABASE_URL.',
      P1011: 'Falló la conexión TLS con Supabase. Revisa la configuración SSL de DATABASE_URL.',
      P1013: 'La URI de PostgreSQL no es válida. Revisa DATABASE_URL.',
      P2021: 'No se encontraron las tablas de Seline en el esquema configurado. Revisa DATABASE_URL.',
      P2022: 'El esquema configurado no coincide con esta versión de Seline. Revisa DATABASE_URL.',
      P2024: 'PostgreSQL está ocupado. Vuelve a intentar en unos segundos.',
    }
    return response.status(503).json({
      message: (code && messages[code]) || 'No se pudo consultar PostgreSQL en Supabase.',
    })
  }
}

@Controller('access')
@UseGuards(DesktopGuard)
@UseFilters(AccessDatabaseFilter)
export class AccessController {
  constructor(@Inject(AccessService) private readonly access: AccessService) {}

  @Get('state') state() { return this.access.status() }

  @Post('setup') setup(@Body() body: unknown) { return this.access.bootstrap(read(accessInputs.setup, body)) }

  @Post('login')
  @HttpCode(200)
  async login(@Body() body: unknown, @Res({ passthrough: true }) response: { setHeader(name: string, value: string): void }) {
    const { session, token } = await this.access.login(read(accessInputs.login, body))
    response.setHeader('x-seline-session', token)
    response.setHeader('Cache-Control', 'no-store')
    return session
  }

  @Get('session') session(@Headers('authorization') authorization?: string) { return this.access.session(authorization) }

  @Post('logout')
  @HttpCode(200)
  logout(@Headers('authorization') authorization?: string) { return this.access.logout(authorization) }

  @Post('branch')
  @HttpCode(200)
  branch(@Headers('authorization') authorization: string | undefined, @Body() body: unknown) {
    return this.access.selectBranch(authorization, read(accessInputs.branch, body).branchId)
  }

  @Get('branch/:id')
  currentBranch(@Headers('authorization') authorization: string | undefined, @Param('id') branchId: string) {
    return this.access.currentBranch(authorization, read(accessInputs.branch, { branchId }).branchId)
  }

  @Get('admin') admin(@Headers('authorization') authorization?: string) { return this.access.adminData(authorization) }

  @Post('users') createUser(@Headers('authorization') authorization: string | undefined, @Body() body: unknown) {
    return this.access.createUser(authorization, read(accessInputs.createUser, body))
  }

  @Post('users/update') updateUser(@Headers('authorization') authorization: string | undefined, @Body() body: unknown) {
    return this.access.updateUser(authorization, read(accessInputs.updateUser, body))
  }

  @Post('roles') createRole(@Headers('authorization') authorization: string | undefined, @Body() body: unknown) {
    return this.access.createRole(authorization, read(accessInputs.createRole, body).name)
  }

  @Post('permissions') createPermission(@Headers('authorization') authorization: string | undefined, @Body() body: unknown) {
    return this.access.createPermission(authorization, read(accessInputs.createPermission, body).permissionId)
  }

  @Post('grants') grant(@Headers('authorization') authorization: string | undefined, @Body() body: unknown) {
    return this.access.grant(authorization, read(accessInputs.grant, body))
  }
}
