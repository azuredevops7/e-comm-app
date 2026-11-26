# API overview

All public endpoints are routed through `/api` on the Express gateway.

- `POST /api/users/register`, `POST /api/users/login`, `GET /api/users/:id`
- `GET /api/products?q=&category=&limit=`, `GET /api/products/:id`, `POST /api/products`
- `GET|PUT|DELETE /api/carts/:id`
- `GET|POST /api/orders`, `GET /api/orders/:id`
- `POST /api/payments`
- `GET|POST /api/notifications`

Each service exposes `GET /health`, `GET /ready`, and `GET /metrics`. OpenAPI files are beside service source under `openapi.yaml`.
