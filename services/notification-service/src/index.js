import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import client from 'prom-client'
import amqp from 'amqplib'
import { createMockNotification } from './notification.js'

const app = express()
app.use(cors())
app.use(express.json())
client.collectDefaultMetrics()

const log = (level, msg, extra = {}) => console.log(JSON.stringify({
  level, msg, service: 'notification-service', time: new Date().toISOString(), ...extra
}))
const sent = []
let channel

function recordNotification(message) {
  const notification = createMockNotification(message)
  sent.push(notification)
  log('info', 'Mock notification sent', { id: notification.id })
  return notification
}

async function connectRabbit() {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL)
    channel = await connection.createChannel()
    await channel.assertExchange('commerce.events', 'topic', { durable: true })
    const queue = await channel.assertQueue('notification-service.payment-completed', { durable: true })
    await channel.bindQueue(queue.queue, 'commerce.events', 'payment.completed')
    await channel.consume(queue.queue, message => {
      if (!message) return
      try {
        const payment = JSON.parse(message.content.toString())
        recordNotification(`Payment ${payment.status} for order ${payment.orderId}`)
        channel.ack(message)
      } catch (error) {
        log('error', 'Payment notification failed', { error: error.message })
        channel.nack(message, false, true)
      }
    })
    connection.on('close', () => {
      channel = null
      setTimeout(connectRabbit, 3000).unref()
    })
    log('info', 'RabbitMQ notification consumer connected')
  } catch (error) {
    channel = null
    log('warn', 'RabbitMQ unavailable; retrying', { error: error.message })
    setTimeout(connectRabbit, 3000).unref()
  }
}

app.get('/health', (_, res) => res.json({ status: 'ok', service: 'notification-service' }))
app.get('/ready', (_, res) => res.json({ status: 'ready', messaging: channel ? 'connected' : 'degraded' }))
app.get('/metrics', async (_, res) => {
  res.set('Content-Type', client.register.contentType)
  res.send(await client.register.metrics())
})
app.post('/api/notifications', (req, res) => {
  res.status(201).json(recordNotification(req.body?.message || 'Order update'))
})
app.get('/api/notifications', (_, res) => res.json(sent))

const port = process.env.PORT || 3000
app.listen(port, () => {
  log('info', 'Notification service listening', { port })
  if (process.env.RABBITMQ_URL) connectRabbit()
})
