export function createProductQuery({ search = '', category = '', page = 1, limit = 12 } = {}) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) })
  if (search.trim()) params.set('q', search.trim())
  if (category) params.set('category', category)
  return params.toString()
}
