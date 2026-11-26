import test from 'node:test'
import assert from 'node:assert/strict'
import { createMockNotification } from './notification.js'

test('mock notifications contain the message and delivery channel', () => {
  const notification = createMockNotification('Order paid')
  assert.equal(notification.message, 'Order paid')
  assert.equal(notification.channel, 'console-mock')
  assert.ok(notification.id.startsWith('notice-'))
})
