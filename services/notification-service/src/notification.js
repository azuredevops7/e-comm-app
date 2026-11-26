export function createMockNotification(message) {
  return {
    id: `notice-${Date.now()}`,
    channel: 'console-mock',
    message
  }
}
