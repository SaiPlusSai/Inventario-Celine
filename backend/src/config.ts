export function readApiPort(value: string | undefined): number {
  if (value === undefined) return 0
  if (!/^\d+$/.test(value) || Number(value) > 65535) {
    throw new Error('SELINE_API_PORT debe ser un entero entre 0 y 65535.')
  }
  return Number(value)
}

export function readDatabaseUrl(value: string): URL {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error('DATABASE_URL debe contener una URI válida de PostgreSQL.')
  }
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname) {
    throw new Error('DATABASE_URL debe contener una URI válida de PostgreSQL.')
  }
  return url
}
