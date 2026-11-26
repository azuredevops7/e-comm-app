import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateOrderTotal } from './order.js'

test('order totals are derived from item prices and quantities', () => {
  assert.equal(calculateOrderTotal([{ price: 12.5 }, { price: 3, quantity: 2 }]), 18.5)
})

test('order totals reject empty items, negative prices, and invalid quantities', () => {
  assert.ok(Number.isNaN(calculateOrderTotal([])))
  assert.ok(Number.isNaN(calculateOrderTotal([{ price: -2 }])))
  assert.ok(Number.isNaN(calculateOrderTotal([{ price: 2, quantity: 1.5 }])))
})
