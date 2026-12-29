import { Prisma, PrismaClient } from '@prisma/client'

export function createDatabase(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) throw new Error('Falta DATABASE_URL.')
  const url = new URL(connectionString)
  if (!url.searchParams.has('connection_limit')) url.searchParams.set('connection_limit', '4')
  return new PrismaClient({ datasourceUrl: url.href })
}

export function parseMoney(value: string): Prisma.Decimal {
  if (typeof value !== 'string' || !/^\d+(?:\.\d{1,2})?(?![\s\S])/.test(value)) {
    throw new Error('El importe debe tener como máximo dos decimales.')
  }
  return new Prisma.Decimal(value)
}
