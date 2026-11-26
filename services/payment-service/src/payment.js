export function createMockPayment(orderId, amount, simulateFailure = false) {
  return {
    id: `pay-${orderId}`,
    orderId,
    amount: Number(amount),
    status: simulateFailure ? 'failed' : 'succeeded',
    provider: 'mock'
  }
}
