import 'dotenv/config'
import { randomUUID } from 'node:crypto'
import express from 'express'
import cors from 'cors'
import client from 'prom-client'
import { Pool } from 'pg'
import { hashPassword, signToken, verifyPassword, verifyToken } from './auth.js'

const app = express()
app.use(cors())
app.use(express.json())
client.collectDefaultMetrics()

const log = (level, msg, extra = {}) => console.log(JSON.stringify({
  level, msg, service: 'user-service', time: new Date().toISOString(), ...extra
}))
const users = new Map()
const pool = process.env.POSTGRES_URL ? new Pool({ connectionString: process.env.POSTGRES_URL }) : null
const jwtSecret = process.env.JWT_SECRET

app.get('/health', (_, res) => res.json({ status: 'ok', service: 'user-service' }))
app.get('/ready', async (_, res) => {
  try {
    if (pool) await pool.query('SELECT 1')
    res.json({ status: 'ready' })
  } catch {
    res.status(503).json({ status: 'not-ready' })
  }
})
app.get('/metrics', async (_, res) => {
  res.set('Content-Type', client.register.contentType)
  res.send(await client.register.metrics())
})

app.post('/api/users/register', async (req, res) => {
  const { name = 'Student', password } = req.body || {}
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'email and a password of at least 8 characters are required' })
  }
  const user = {
    id: `user-${randomUUID()}`,
    name: String(name).trim() || 'Student',
    email,
    role: 'customer'
  }
  try {
    user.passwordHash = await hashPassword(password)
    if (pool) {
      const result = await pool.query(
        'INSERT INTO users (id, name, email, role, password_hash) VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, role',
        [user.id, user.name, user.email, user.role, user.passwordHash]
      )
      Object.assign(user, result.rows[0])
    } else {
      if ([...users.values()].some(existing => existing.email === email)) {
        return res.status(409).json({ error: 'Email is already registered' })
      }
      users.set(user.id, user)
    }
    log('info', 'User registered', { id: user.id })
    res.status(201).json(publicUser(user))
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: 'Email is already registered' })
    log('error', 'User registration failed', { error: error.message })
    res.status(503).json({ error: 'User store unavailable' })
  }
})

app.post('/api/users/login', async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    const result = pool
      ? await pool.query('SELECT id, name, email, role, password_hash FROM users WHERE email = $1', [email])
      : { rows: [...users.values()].filter(user => user.email === email).map(user => ({
          ...user,
          password_hash: user.passwordHash
        })) }
    const user = result.rows[0]
    if (!user || !await verifyPassword(req.body?.password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }
    const safeUser = { id: user.id, name: user.name, email: user.email, role: user.role }
    res.json({ token: signToken(safeUser, jwtSecret), user: safeUser })
  } catch (error) {
    log('error', 'User lookup failed', { error: error.message })
    res.status(error.message.includes('JWT_SECRET') ? 500 : 503).json({
      error: error.message.includes('JWT_SECRET') ? 'Authentication is not configured' : 'User store unavailable'
    })
  }
})

app.get('/api/users/me', (req, res) => {
  try {
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, '')
    const claims = verifyToken(token, jwtSecret)
    res.json({ id: claims.sub, email: claims.email, role: claims.role })
  } catch {
    res.status(401).json({ error: 'A valid bearer token is required' })
  }
})

app.get('/api/users/:id', async (req, res) => {
  let claims
  try {
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, '')
    claims = verifyToken(token, jwtSecret)
  } catch {
    return res.status(401).json({ error: 'A valid bearer token is required' })
  }
  if (claims.role !== 'admin' && claims.sub !== req.params.id) {
    return res.status(403).json({ error: 'You may only view your own account' })
  }

  try {
    const result = pool
      ? await pool.query('SELECT id, name, email, role FROM users WHERE id = $1', [req.params.id])
      : { rows: [users.get(req.params.id)].filter(Boolean) }
    result.rows[0]
      ? res.json(publicUser(result.rows[0]))
      : res.status(404).json({ error: 'User not found' })
  } catch (error) {
    log('error', 'User lookup failed', { error: error.message })
    res.status(503).json({ error: 'User store unavailable' })
  }
})

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role }
}

async function ensureAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD
  if (!email && !password) return
  if (!email || !password || password.length < 8) {
    throw new Error('Set both ADMIN_EMAIL and an ADMIN_PASSWORD of at least 8 characters')
  }

  const passwordHash = await hashPassword(password)
  if (pool) {
    await pool.query(
      `INSERT INTO users (id, name, email, role, password_hash)
       VALUES ($1, 'Store Admin', $2, 'admin', $3)
       ON CONFLICT (email) DO UPDATE SET role = 'admin', password_hash = EXCLUDED.password_hash`,
      [`admin-${randomUUID()}`, email, passwordHash]
    )
  } else {
    const existing = [...users.values()].find(user => user.email === email)
    if (existing) {
      existing.role = 'admin'
      existing.passwordHash = passwordHash
    }
    else {
      const id = `admin-${randomUUID()}`
      users.set(id, { id, name: 'Store Admin', email, role: 'admin', passwordHash })
    }
  }
}

const port = process.env.PORT || 3000
if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must contain at least 32 characters')
}
ensureAdmin()
  .then(() => app.listen(port, () => log('info', 'User service listening', { port })))
  .catch(error => {
    log('error', 'User service startup failed', { error: error.message })
    process.exitCode = 1
  })
