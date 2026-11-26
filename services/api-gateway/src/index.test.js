import test from 'node:test'
import assert from 'node:assert/strict'
import { targetForPath } from './routing.js'

const targets = {
  users: 'http://users',
  products: 'http://products',
  carts: 'http://carts',
  orders: 'http://orders',
  payments: 'http://payments',
  notifications: 'http://notifications'
}

test('gateway routes category and nested API paths to the correct services', () => {
  assert.equal(targetForPath('/api/categories', targets), targets.products)
  assert.equal(targetForPath('/api/products/sku-1', targets), targets.products)
  assert.equal(targetForPath('/api/users/login', targets), targets.users)
  assert.equal(targetForPath('/api/orders', targets), targets.orders)
})

test('gateway does not route unknown or similarly prefixed paths', () => {
  assert.equal(targetForPath('/api/products-old', targets), null)
  assert.equal(targetForPath('/not-api', targets), null)
})
