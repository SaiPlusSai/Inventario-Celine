import { Prisma, PrismaClient } from '@prisma/client'
import { readDatabaseUrl } from '../config'

export function createDatabase(connectionString = process.env.DATABASE_URL, onQueryDuration?: (ms: number) => void) {
  if (!connectionString) throw new Error('Falta DATABASE_URL.')
  const url = readDatabaseUrl(connectionString)
  if (!url.searchParams.has('connection_limit')) url.searchParams.set('connection_limit', '4')
  if (!url.searchParams.has('connect_timeout')) url.searchParams.set('connect_timeout', '5')
  if (!url.searchParams.has('pool_timeout')) url.searchParams.set('pool_timeout', '5')
  const client = new PrismaClient({
    datasourceUrl: url.href,
    log: onQueryDuration ? [{ emit: 'event', level: 'query' }] : [],
  })
  if (onQueryDuration) client.$on('query', event => onQueryDuration(event.duration))
  return client
}

export function parseMoney(value: string): Prisma.Decimal {
  if (typeof value !== 'string' || !/^\d+(?:\.\d{1,2})?(?![\s\S])/.test(value)) {
    throw new Error('El importe debe tener como máximo dos decimales.')
  }
  return new Prisma.Decimal(value)
}
