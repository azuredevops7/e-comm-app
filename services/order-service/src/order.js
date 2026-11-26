export function calculateOrderTotal(items) {
  if (!Array.isArray(items) || items.length === 0) return Number.NaN
  return items.reduce((sum, item) => {
    const price = Number(item?.price)
    const quantity = Number(item?.quantity || 1)
    return sum + (Number.isFinite(price) && price >= 0 && Number.isInteger(quantity) && quantity > 0
      ? price * quantity
      : Number.NaN)
  }, 0)
}
