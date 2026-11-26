import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import client from 'prom-client'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { MongoClient, ObjectId } from 'mongodb'
import { normalizeProduct, paginateProducts, productInput } from './catalog.js'

const app = express()
app.use(cors())
app.use(express.json())
client.collectDefaultMetrics()

const log = (level, msg, extra = {}) => console.log(JSON.stringify({
  level, msg, service: 'product-service', time: new Date().toISOString(), ...extra
}))
const products = new Map()
const jwtSecret = process.env.JWT_SECRET
let mongo

async function connectMongo() {
  try {
    const client = new MongoClient(process.env.MONGO_URL || 'mongodb://localhost:27017')
    mongo = (await client.connect()).db('ecommerce')
    log('info', 'MongoDB connected')
  } catch (error) {
    mongo = null
    log('warn', 'MongoDB unavailable; retrying', { error: error.message })
    setTimeout(connectMongo, 3000).unref()
  }
}

function requireAdmin(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '')
  try {
    if (!jwtSecret || !token) throw new Error('Missing token')
    const [headerPart, payloadPart, signaturePart] = token.split('.')
    const header = JSON.parse(Buffer.from(headerPart, 'base64url').toString('utf8'))
    const payload = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8'))
    if (header.alg !== 'HS256') throw new Error('Unsupported token algorithm')
    const expected = createHmac('sha256', jwtSecret)
      .update(`${headerPart}.${payloadPart}`)
      .digest()
    const actual = Buffer.from(signaturePart, 'base64url')
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      throw new Error('Invalid token signature')
    }
    if (payload.role !== 'admin' || !payload.sub || payload.exp <= Date.now() / 1000) {
      return res.status(403).json({ error: 'Administrator role is required' })
    }
    next()
  } catch {
    res.status(401).json({ error: 'A valid administrator bearer token is required' })
  }
}

async function readProducts() {
  if (mongo) {
    const items = await mongo.collection('products').find({}).sort({ name: 1 }).toArray()
    return items.map(normalizeProduct)
  }
  return [...products.values()]
}

app.get('/health', (_, res) => res.json({ status: 'ok', service: 'product-service' }))
app.get('/ready', (_, res) => res.status(mongo ? 200 : 503).json({ status: mongo ? 'ready' : 'not-ready' }))
app.get('/metrics', async (_, res) => {
  res.set('Content-Type', client.register.contentType)
  res.send(await client.register.metrics())
})

app.get('/api/categories', async (_, res) => {
  try {
    const categories = [...new Set((await readProducts()).map(product => product.category))].sort()
    res.json(categories)
  } catch (error) {
    log('error', 'Category listing failed', { error: error.message })
    res.status(503).json({ error: 'Catalog unavailable' })
  }
})

app.get('/api/products', async (req, res) => {
  try {
    res.json(paginateProducts(await readProducts(), req.query))
  } catch (error) {
    log('error', 'Product listing failed', { error: error.message })
    res.status(503).json({ error: 'Catalog unavailable' })
  }
})

app.get('/api/products/:id', async (req, res) => {
  try {
    let product
    if (mongo) {
      const candidates = [req.params.id]
      if (ObjectId.isValid(req.params.id)) candidates.push(new ObjectId(req.params.id))
      const document = await mongo.collection('products').findOne({ _id: { $in: candidates } })
      product = document ? normalizeProduct(document) : null
    } else {
      product = products.get(req.params.id)
    }
    product ? res.json(product) : res.status(404).json({ error: 'Product not found' })
  } catch (error) {
    log('error', 'Product lookup failed', { error: error.message })
    res.status(503).json({ error: 'Catalog unavailable' })
  }
})

app.post('/api/products', requireAdmin, async (req, res) => {
  const input = productInput(req.body || {})
  if (!input) return res.status(400).json({ error: 'A name, non-negative price, and non-negative integer stock are required' })
  const product = { id: `sku-${Date.now()}`, ...input }
  try {
    if (mongo) await mongo.collection('products').insertOne({ _id: product.id, ...input })
    else products.set(product.id, product)
    log('info', 'Product created', { id: product.id })
    res.status(201).json(product)
  } catch (error) {
    log('error', 'Product creation failed', { error: error.message })
    res.status(503).json({ error: 'Catalog unavailable' })
  }
})

app.patch('/api/products/:id', requireAdmin, async (req, res) => {
  try {
    const current = mongo
      ? await mongo.collection('products').findOne({ _id: { $in: [
          req.params.id,
          ...(ObjectId.isValid(req.params.id) ? [new ObjectId(req.params.id)] : [])
        ] } })
      : products.get(req.params.id)
    if (!current) return res.status(404).json({ error: 'Product not found' })
    const input = productInput(req.body || {}, normalizeProduct(current))
    if (!input) return res.status(400).json({ error: 'Product fields are invalid' })
    if (mongo) await mongo.collection('products').updateOne({ _id: current._id }, { $set: input })
    else products.set(req.params.id, { ...current, ...input })
    res.json({ id: req.params.id, ...input })
  } catch (error) {
    log('error', 'Product update failed', { error: error.message })
    res.status(503).json({ error: 'Catalog unavailable' })
  }
})

app.delete('/api/products/:id', requireAdmin, async (req, res) => {
  try {
    if (mongo) {
      const result = await mongo.collection('products').deleteOne({ _id: { $in: [
        req.params.id,
        ...(ObjectId.isValid(req.params.id) ? [new ObjectId(req.params.id)] : [])
      ] } })
      if (!result.deletedCount) return res.status(404).json({ error: 'Product not found' })
    } else if (!products.delete(req.params.id)) {
      return res.status(404).json({ error: 'Product not found' })
    }
    res.status(204).end()
  } catch (error) {
    log('error', 'Product deletion failed', { error: error.message })
    res.status(503).json({ error: 'Catalog unavailable' })
  }
})

const port = process.env.PORT || 3000
app.listen(port, () => {
  log('info', 'Product service listening', { port })
  connectMongo()
})
