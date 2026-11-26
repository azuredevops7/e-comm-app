import test from 'node:test'
import assert from 'node:assert/strict'
import { isCartItems } from './cart.js'

test('cart accepts product item arrays and rejects invalid values', () => {
  assert.equal(isCartItems([{ id: 'sku-1', quantity: 1 }]), true)
  assert.equal(isCartItems([]), true)
  assert.equal(isCartItems('not-an-array'), false)
  assert.equal(isCartItems([null]), false)
  assert.equal(isCartItems([['nested-array']]), false)
})
