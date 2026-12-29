import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto'

const options = { N: 2 ** 17, r: 8, p: 1, maxmem: 160 * 1024 * 1024 }
const dummyHash = `scrypt-v1:${'00'.repeat(16)}:${'00'.repeat(32)}`

function derive(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 32, options, (error, key) => error ? reject(error) : resolve(key))
  })
}

export function localSecret() {
  return randomBytes(32).toString('base64url')
}

export function digestSecret(secret: string) {
  return createHash('sha256').update(secret).digest('hex')
}

export function matchesSecret(candidate: string | undefined, expected: string) {
  return candidate !== undefined && timingSafeEqual(
    Buffer.from(digestSecret(candidate), 'hex'), Buffer.from(digestSecret(expected), 'hex'),
  )
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  return `scrypt-v1:${salt.toString('hex')}:${(await derive(password, salt)).toString('hex')}`
}

export async function verifyPassword(password: string, hash: string | null | undefined) {
  const [, salt, expected] = (hash ?? dummyHash).split(':')
  const derived = await derive(password, Buffer.from(salt, 'hex'))
  return timingSafeEqual(derived, Buffer.from(expected, 'hex')) && Boolean(hash)
}
