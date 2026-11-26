import test from 'node:test'
import assert from 'node:assert/strict'
import { createMockPayment } from './payment.js'

test('mock payments return deterministic success and failure outcomes', () => {
  assert.equal(createMockPayment('order-1', 10).status, 'succeeded')
  assert.deepEqual(createMockPayment('order-2', 4.5, true), {
    id: 'pay-order-2',
    orderId: 'order-2',
    amount: 4.5,
    status: 'failed',
    provider: 'mock'
  })
})
