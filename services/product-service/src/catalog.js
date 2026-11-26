export function normalizeProduct(product) {
  return { ...product, id: String(product._id ?? product.id) }
}

export function productInput(body, existing = {}) {
  const name = body.name === undefined ? existing.name : String(body.name).trim()
  const price = body.price === undefined ? existing.price : Number(body.price)
  const stock = body.stock === undefined ? (existing.stock ?? 0) : Number(body.stock)
  if (!name || !Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0) {
    return null
  }
  return {
    name,
    category: body.category === undefined ? (existing.category || 'General') : String(body.category).trim() || 'General',
    price,
    stock,
    description: body.description === undefined ? (existing.description || '') : String(body.description)
  }
}

export function paginateProducts(products, options = {}) {
  const page = Math.max(1, Number.parseInt(options.page, 10) || 1)
  const limit = Math.min(100, Math.max(1, Number.parseInt(options.limit, 10) || 20))
  const query = String(options.q || '').trim().toLowerCase()
  const category = String(options.category || '').trim().toLowerCase()
  const filtered = products.filter(product =>
    (!query || `${product.name} ${product.description || ''}`.toLowerCase().includes(query)) &&
    (!category || product.category.toLowerCase() === category)
  )
  const total = filtered.length
  return {
    items: filtered.slice((page - 1) * limit, page * limit),
    total,
    page,
    limit,
    pages: Math.ceil(total / limit)
  }
}
