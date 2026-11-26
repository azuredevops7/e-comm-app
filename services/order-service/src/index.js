import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import client from 'prom-client'
import amqp from 'amqplib'
import { Pool } from 'pg'
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { calculateOrderTotal } from './order.js'

const app = express()
app.use(cors())
app.use(express.json())
client.collectDefaultMetrics()

const log = (level, msg, extra = {}) => console.log(JSON.stringify({
  level, msg, service: 'order-service', time: new Date().toISOString(), ...extra
}))
const orders = new Map()
const pool = process.env.POSTGRES_URL ? new Pool({ connectionString: process.env.POSTGRES_URL }) : null
let channel

function authenticate(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '')
  try {
    if (!token || !process.env.JWT_SECRET) throw new Error('Missing token')
    const [headerPart, payloadPart, signaturePart] = token.split('.')
    const header = JSON.parse(Buffer.from(headerPart, 'base64url').toString('utf8'))
    const claims = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8'))
    if (header.alg !== 'HS256' || !claims.sub ||
        !Number.isFinite(claims.exp) || claims.exp <= Date.now() / 1000) {
      throw new Error('Invalid token')
    }
    const expected = createHmac('sha256', process.env.JWT_SECRET)
      .update(`${headerPart}.${payloadPart}`)
      .digest()
    const actual = Buffer.from(signaturePart, 'base64url')
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      throw new Error('Invalid signature')
    }
    req.user = claims
    next()
  } catch {
    res.status(401).json({ error: 'A valid bearer token is required' })
  }
}

async function connectRabbit() {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL)
    channel = await connection.createChannel()
    await channel.assertExchange('commerce.events', 'topic', { durable: true })
    const queue = await channel.assertQueue('order-service.payment-completed', { durable: true })
    await channel.bindQueue(queue.queue, 'commerce.events', 'payment.completed')
    await channel.consume(queue.queue, async message => {
      if (!message) return
      try {
        const payment = JSON.parse(message.content.toString())
        if (!payment.orderId || !['succeeded', 'failed'].includes(payment.status)) {
          throw new Error('Invalid payment.completed message')
        }
        if (pool) {
          await pool.query('UPDATE orders SET status = $1 WHERE id = $2', [
            payment.status === 'succeeded' ? 'paid' : 'payment_failed',
            payment.orderId
          ])
        } else {
          const order = orders.get(payment.orderId)
          if (order) order.status = payment.status === 'succeeded' ? 'paid' : 'payment_failed'
        }
        channel.ack(message)
      } catch (error) {
        log('error', 'Payment status update failed', { error: error.message })
        channel.nack(message, false, false)
      }
    })
    connection.on('close', () => {
      channel = null
      setTimeout(connectRabbit, 3000).unref()
    })
    log('info', 'RabbitMQ connected')
  } catch (error) {
    log('warn', 'RabbitMQ unavailable; retrying', { error: error.message })
    setTimeout(connectRabbit, 3000).unref()
  }
}

function fromRow(row) {
  return {
    id: row.id,
    userId: row.user_id,
    items: row.items,
    total: Number(row.total),
    status: row.status,
    createdAt: row.created_at
  }
}

app.get('/health', (_, res) => res.json({ status: 'ok', service: 'order-service' }))
app.get('/ready', async (_, res) => {
  try {
    if (pool) await pool.query('SELECT 1')
    res.json({ status: 'ready', messaging: channel ? 'connected' : 'degraded' })
  } catch {
    res.status(503).json({ status: 'not-ready' })
  }
})
app.get('/metrics', async (_, res) => {
  res.set('Content-Type', client.register.contentType)
  res.send(await client.register.metrics())
})

app.get('/api/orders', authenticate, async (req, res) => {
  try {
    const result = pool
      ? req.user.role === 'admin'
        ? await pool.query('SELECT * FROM orders ORDER BY created_at DESC')
        : await pool.query('SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC', [req.user.sub])
      : { rows: [...orders.values()]
        .filter(order => req.user.role === 'admin' || order.userId === req.user.sub)
        .map(order => ({
          id: order.id, user_id: order.userId, items: order.items, total: order.total,
          status: order.status, created_at: order.createdAt
        })) }
    res.json(result.rows.map(fromRow))
  } catch (error) {
    log('error', 'Order listing failed', { error: error.message })
    res.status(503).json({ error: 'Order store unavailable' })
  }
})

app.get('/api/orders/:id', authenticate, async (req, res) => {
  try {
    const result = pool
      ? await pool.query('SELECT * FROM orders WHERE id = $1', [req.params.id])
      : { rows: [orders.get(req.params.id)].filter(Boolean).map(order => ({
          id: order.id, user_id: order.userId, items: order.items, total: order.total,
          status: order.status, created_at: order.createdAt
        })) }
    const order = result.rows[0]
    if (!order || (req.user.role !== 'admin' && order.user_id !== req.user.sub)) {
      return res.status(404).json({ error: 'Order not found' })
    }
    res.json(fromRow(order))
  } catch (error) {
    log('error', 'Order lookup failed', { error: error.message })
    res.status(503).json({ error: 'Order store unavailable' })
  }
})

app.post('/api/orders', authenticate, async (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : []
  const total = calculateOrderTotal(items)
  if (!items.length || !Number.isFinite(total) || total < 0) {
    return res.status(400).json({ error: 'items with valid prices and quantities are required' })
  }
  const order = {
    id: `order-${randomUUID()}`,
    userId: req.user.sub,
    items,
    total,
    status: 'pending_payment',
    createdAt: new Date().toISOString()
  }
  try {
    if (pool) {
      const result = await pool.query(
        `INSERT INTO orders (id, user_id, items, total, status)
         VALUES ($1, $2, $3::jsonb, $4, $5) RETURNING *`,
        [order.id, order.userId, JSON.stringify(order.items), order.total, order.status]
      )
      Object.assign(order, fromRow(result.rows[0]))
    } else {
      orders.set(order.id, order)
    }
    if (channel) {
      channel.publish('commerce.events', 'order.created', Buffer.from(JSON.stringify(order)), { persistent: true })
    }
    log('info', 'Order created', { id: order.id, total: order.total })
    res.status(201).json(order)
  } catch (error) {
    log('error', 'Order creation failed', { error: error.message })
    res.status(503).json({ error: 'Order could not be saved' })
  }
})

const port = process.env.PORT || 3000
app.listen(port, () => {
  log('info', 'Order service listening', { port })
  if (process.env.RABBITMQ_URL) connectRabbit()
})
