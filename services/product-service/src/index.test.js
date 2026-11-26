import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeProduct, paginateProducts, productInput } from './catalog.js'

const products = [
  { id: '1', name: 'Canvas Bag', category: 'Accessories', price: 10, description: 'Lightweight' },
  { id: '2', name: 'Desk Lamp', category: 'Home', price: 20, description: 'LED light' },
  { id: '3', name: 'Canvas Sleeve', category: 'Accessories', price: 15, description: 'Laptop sleeve' }
]

test('catalog search, category filter, and pagination combine correctly', () => {
  const result = paginateProducts(products, { q: 'canvas', category: 'accessories', page: '2', limit: '1' })
  assert.equal(result.total, 2)
  assert.equal(result.pages, 2)
  assert.equal(result.items[0].id, '3')
})

test('product input rejects invalid prices and stock', () => {
  assert.equal(productInput({ name: 'Bad', price: -1, stock: 1 }), null)
  assert.equal(productInput({ name: 'Bad', price: 1, stock: 1.5 }), null)
})

test('Mongo product identifiers are exposed as strings', () => {
  assert.equal(normalizeProduct({ _id: 42, name: 'Demo' }).id, '42')
})
