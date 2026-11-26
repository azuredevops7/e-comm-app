import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import client from 'prom-client'
import amqp from 'amqplib'
import { Pool } from 'pg'
import { createMockPayment } from './payment.js'

const app = express()
app.use(cors())
app.use(express.json())
client.collectDefaultMetrics()

const log = (level, msg, extra = {}) => console.log(JSON.stringify({
  level, msg, service: 'payment-service', time: new Date().toISOString(), ...extra
}))
const payments = new Map()
const pool = process.env.POSTGRES_URL ? new Pool({ connectionString: process.env.POSTGRES_URL }) : null
let channel

async function savePayment(orderId, amount, simulateFailure = process.env.MOCK_PAYMENT_FAILURE === 'true') {
  const payment = createMockPayment(orderId, amount, simulateFailure)
  if (pool) {
    const result = await pool.query(
      `INSERT INTO payments (id, order_id, amount, status, provider)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (order_id) DO UPDATE SET order_id = EXCLUDED.order_id
       RETURNING id, order_id, amount, status, provider`,
      [payment.id, payment.orderId, payment.amount, payment.status, payment.provider]
    )
    return {
      id: result.rows[0].id,
      orderId: result.rows[0].order_id,
      amount: Number(result.rows[0].amount),
      status: result.rows[0].status,
      provider: result.rows[0].provider
    }
  }
  if (!payments.has(orderId)) payments.set(orderId, payment)
  return payments.get(orderId)
}

async function handleOrder(message) {
  const order = JSON.parse(message.content.toString())
  if (!order.id || !Number.isFinite(Number(order.total)) || Number(order.total) < 0) {
    throw new Error('Invalid order.created message')
  }
  const payment = await savePayment(order.id, order.total)
  channel.publish('commerce.events', 'payment.completed', Buffer.from(JSON.stringify(payment)), { persistent: true })
  log('info', 'Mock payment completed from order event', { id: payment.id, orderId: order.id })
}

async function connectRabbit() {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL)
    channel = await connection.createChannel()
    await channel.assertExchange('commerce.events', 'topic', { durable: true })
    const queue = await channel.assertQueue('payment-service.order-created', { durable: true })
    await channel.bindQueue(queue.queue, 'commerce.events', 'order.created')
    await channel.consume(queue.queue, async message => {
      if (!message) return
      try {
        await handleOrder(message)
        channel.ack(message)
      } catch (error) {
        log('error', 'Order payment processing failed', { error: error.message })
        channel.nack(message, false, true)
      }
    })
    connection.on('close', () => {
      channel = null
      setTimeout(connectRabbit, 3000).unref()
    })
    log('info', 'RabbitMQ consumer connected')
  } catch (error) {
    channel = null
    log('warn', 'RabbitMQ unavailable; retrying', { error: error.message })
    setTimeout(connectRabbit, 3000).unref()
  }
}

app.get('/health', (_, res) => res.json({ status: 'ok', service: 'payment-service' }))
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
app.post('/api/payments', async (req, res) => {
  const { orderId, simulateFailure = false } = req.body || {}
  const amount = Number(req.body?.amount)
  if (!orderId || !Number.isFinite(amount) || amount < 0) {
    return res.status(400).json({ error: 'orderId and a non-negative amount are required' })
  }
  try {
    const payment = await savePayment(
      String(orderId),
      amount,
      Boolean(simulateFailure) || process.env.MOCK_PAYMENT_FAILURE === 'true'
    )
    if (channel) {
      channel.publish('commerce.events', 'payment.completed', Buffer.from(JSON.stringify(payment)), { persistent: true })
    }
    log('info', 'Mock payment completed', { id: payment.id, orderId })
    res.status(201).json(payment)
  } catch (error) {
    log('error', 'Payment persistence failed', { error: error.message })
    res.status(503).json({ error: 'Payment could not be recorded' })
  }
})

const port = process.env.PORT || 3000
app.listen(port, () => {
  log('info', 'Payment service listening', { port })
  if (process.env.RABBITMQ_URL) connectRabbit()
})
