import { describe, it, expect } from 'vitest'
import { createProductQuery } from './productQuery.js'
import { readApiResponse } from './api.js'

describe('product query builder', () => {
  it('encodes search and category together with pagination', () => {
    const query = new URLSearchParams(createProductQuery({
      search: 'desk lamp',
      category: 'Home & Office',
      page: 2,
      limit: 12
    }))
    expect(query.get('q')).toBe('desk lamp')
    expect(query.get('category')).toBe('Home & Office')
    expect(query.get('page')).toBe('2')
    expect(query.get('limit')).toBe('12')
  })

  it('omits empty optional filters', () => {
    expect(createProductQuery({ search: '  ', category: '' })).toBe('page=1&limit=12')
  })
})

describe('API response parsing', () => {
  it('uses the server error message for a conflict', async () => {
    const response = {
      ok: false,
      status: 409,
      statusText: 'Conflict',
      text: async () => JSON.stringify({ error: 'Email is already registered' })
    }

    await expect(readApiResponse(response)).rejects.toThrow('Email is already registered')
  })

  it('falls back to a status message when the server response is not JSON', async () => {
    const response = {
      ok: false,
      status: 502,
      statusText: 'Bad Gateway',
      text: async () => 'Bad gateway'
    }

    await expect(readApiResponse(response)).rejects.toThrow('API 502: Bad Gateway')
  })
})
