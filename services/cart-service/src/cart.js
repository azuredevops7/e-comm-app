export function isCartItems(items) {
  return Array.isArray(items) && items.every(item => item && typeof item === 'object' && !Array.isArray(item))
}
