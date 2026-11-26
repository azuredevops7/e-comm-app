import { describe, it, expect } from 'vitest'
import { createProductQuery } from './productQuery.js'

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
