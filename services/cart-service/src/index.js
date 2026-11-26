import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import client from 'prom-client'
import Redis from 'ioredis'
import { isCartItems } from './cart.js'

const app = express()
app.use(cors())
app.use(express.json())
client.collectDefaultMetrics()

const log = (level, msg, extra = {}) => console.log(JSON.stringify({
  level, msg, service: 'cart-service', time: new Date().toISOString(), ...extra
}))
const carts = new Map()
const redis = process.env.REDIS_URL
  ? new Redis(process.env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1 })
  : null
let redisReady = false

if (redis) {
  redis.on('ready', () => { redisReady = true; log('info', 'Redis connected') })
  redis.on('close', () => { redisReady = false })
  redis.on('error', error => log('warn', 'Redis unavailable; using in-memory cart fallback', { error: error.message }))
  redis.connect().catch(() => {})
}

app.get('/health', (_, res) => res.json({ status: 'ok', service: 'cart-service' }))
app.get('/ready', (_, res) => res.json({ status: 'ready', storage: redisReady ? 'redis' : 'degraded' }))
app.get('/metrics', async (_, res) => {
  res.set('Content-Type', client.register.contentType)
  res.send(await client.register.metrics())
})

app.get('/api/carts/:id', async (req, res) => {
  try {
    const items = redisReady
      ? JSON.parse((await redis.get(`cart:${req.params.id}`)) || '[]')
      : (carts.get(req.params.id) || [])
    res.json({ id: req.params.id, items })
  } catch (error) {
    log('error', 'Cart lookup failed', { error: error.message })
    res.status(503).json({ error: 'Cart store unavailable' })
  }
})

app.put('/api/carts/:id', async (req, res) => {
  if (!isCartItems(req.body?.items)) return res.status(400).json({ error: 'items must be an array of products' })
  try {
    const items = req.body.items
    if (redisReady) await redis.set(`cart:${req.params.id}`, JSON.stringify(items))
    else carts.set(req.params.id, items)
    log('info', 'Cart updated', { id: req.params.id, itemCount: items.length })
    res.json({ id: req.params.id, items })
  } catch (error) {
    log('error', 'Cart update failed', { error: error.message })
    res.status(503).json({ error: 'Cart store unavailable' })
  }
})

app.delete('/api/carts/:id', async (req, res) => {
  try {
    if (redisReady) await redis.del(`cart:${req.params.id}`)
    carts.delete(req.params.id)
    res.status(204).end()
  } catch (error) {
    log('error', 'Cart deletion failed', { error: error.message })
    res.status(503).json({ error: 'Cart store unavailable' })
  }
})

const port = process.env.PORT || 3000
app.listen(port, () => log('info', 'Cart service listening', { port }))
