export function readApiPort(value: string | undefined): number {
  if (value === undefined) return 0
  if (!/^\d+$/.test(value) || Number(value) > 65535) {
    throw new Error('SELINE_API_PORT debe ser un entero entre 0 y 65535.')
  }
  return Number(value)
}
