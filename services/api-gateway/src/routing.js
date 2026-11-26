const routes = [
  [/^\/api\/users(?:\/|$)/, 'users'],
  [/^\/api\/categories(?:\/|$)/, 'products'],
  [/^\/api\/products(?:\/|$)/, 'products'],
  [/^\/api\/carts(?:\/|$)/, 'carts'],
  [/^\/api\/orders(?:\/|$)/, 'orders'],
  [/^\/api\/payments(?:\/|$)/, 'payments'],
  [/^\/api\/notifications(?:\/|$)/, 'notifications']
]

export function targetForPath(path, targets) {
  const route = routes.find(([pattern]) => pattern.test(path))
  return route ? targets[route[1]] : null
}
