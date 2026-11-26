import test from 'node:test'
import assert from 'node:assert/strict'
import { hashPassword, signToken, verifyPassword, verifyToken } from './auth.js'

test('password hashes verify without storing the original password', async () => {
  const hash = await hashPassword('student-password')
  assert.notEqual(hash, 'student-password')
  assert.equal(await verifyPassword('student-password', hash), true)
  assert.equal(await verifyPassword('wrong-password', hash), false)
})

test('signed bearer claims verify and cannot be changed', () => {
  const user = { id: 'user-1', email: 'student@example.test', role: 'customer' }
  const token = signToken(user, 'test-secret')
  assert.equal(verifyToken(token, 'test-secret').sub, user.id)
  const [header, payload, signature] = token.split('.')
  const changedSignature = `${signature[0] === 'A' ? 'B' : 'A'}${signature.slice(1)}`
  assert.throws(() => verifyToken(`${header}.${payload}.${changedSignature}`, 'test-secret'))
})

test('expired or missing-secret tokens are rejected', () => {
  const user = { id: 'user-1', email: 'student@example.test', role: 'customer' }
  assert.throws(() => verifyToken(signToken(user, 'test-secret', -1), 'test-secret'))
  assert.throws(() => signToken(user, ''))
})
