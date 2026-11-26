import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(scryptCallback)

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  const derivedKey = await scrypt(password, salt, 64)
  return `scrypt$${salt}$${derivedKey.toString('hex')}`
}

export async function verifyPassword(password, storedHash) {
  if (typeof password !== 'string') return false
  const [algorithm, salt, expectedHex] = String(storedHash || '').split('$')
  if (algorithm !== 'scrypt' || !salt || !/^[a-f0-9]{128}$/i.test(expectedHex || '')) return false

  const actual = await scrypt(password, salt, 64)
  const expected = Buffer.from(expectedHex, 'hex')
  return timingSafeEqual(actual, expected)
}

function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url')
}

export function signToken(user, secret, lifetimeSeconds = 3600) {
  if (!secret) throw new Error('JWT_SECRET is required to issue tokens')

  const now = Math.floor(Date.now() / 1000)
  const header = encode({ alg: 'HS256', typ: 'JWT' })
  const payload = encode({
    sub: user.id,
    email: user.email,
    role: user.role,
    iat: now,
    exp: now + lifetimeSeconds
  })
  const content = `${header}.${payload}`
  const signature = createHmac('sha256', secret).update(content).digest('base64url')
  return `${content}.${signature}`
}

export function verifyToken(token, secret) {
  if (!secret) throw new Error('JWT_SECRET is required to verify tokens')
  const parts = String(token || '').split('.')
  if (parts.length !== 3) throw new Error('Invalid token')

  const [encodedHeader, encodedPayload, signature] = parts
  const header = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString('utf8'))
  if (header.alg !== 'HS256') throw new Error('Unsupported token algorithm')

  const expected = createHmac('sha256', secret)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest()
  const actual = Buffer.from(signature, 'base64url')
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    throw new Error('Invalid token signature')
  }

  const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'))
  if (!payload.sub || !['customer', 'admin'].includes(payload.role) ||
      !Number.isFinite(payload.exp) || payload.exp <= Date.now() / 1000) {
    throw new Error('Expired or invalid token')
  }
  return payload
}
