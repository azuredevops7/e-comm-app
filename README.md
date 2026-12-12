# Student Commerce Platform

A beginner-readable microservice e-commerce learning project. It uses a React/Vite/Tailwind storefront, an Express gateway, seven small Node/Express services, and local Docker or Kubernetes dependencies.

## Architecture

```mermaid
flowchart LR
    Browser[Customer / Admin] --> Frontend[React + Vite + Tailwind]
    Frontend --> Ingress[NGINX Ingress]
    Ingress -->|/| Frontend
    Ingress -->|/api| Gateway[Express API Gateway]
    Gateway --> Users[User Service]
    Gateway --> Products[Product Service]
    Gateway --> Cart[Cart Service]
    Gateway --> Orders[Order Service]
    Gateway --> Payments[Payment Service]
    Users --> Postgres[(PostgreSQL)]
    Orders --> Postgres
    Payments --> Postgres
    Products --> Mongo[(MongoDB)]
    Cart --> Redis[(Redis)]
    Orders -->|order.created| RabbitMQ[(RabbitMQ)]
    RabbitMQ --> Payments
    Payments -->|payment.completed| RabbitMQ
    RabbitMQ --> Notifications[Notification Service]
    Gateway -. metrics .-> Prometheus[Prometheus + Grafana]
    Services[All services] -. structured logs .-> Logs[Fluent Bit + Loki]
```

This is a learning project, not a production commerce system. User passwords
are hashed and APIs use signed JWTs with customer/admin roles, but production
OIDC, token refresh/revocation, TLS, rate limiting, and threat modeling are
outside scope. Payments and notifications are mocked.

## Repository layout

- `apps/frontend` — storefront pages
- `services/*` — gateway and six domain services
- `packages/contracts` — shared event names/OpenAPI base
- `database/*` — PostgreSQL initialization, MongoDB seed, Redis notes
- `deploy/compose` — local stack
- `deploy/kubernetes` — Kustomize base/dev/prod
- `observability` — Prometheus, Grafana, and logging
- `.github/workflows` — CI, GHCR publishing, and configured-cluster deployment
- `services/*/openapi.yaml` — OpenAPI 3 API contracts for each service/gateway

## Quick start

Prerequisites: Docker with Compose, Node 20+ (optional for host runs), and kubectl (optional).

1. Copy `.env.example` to `.env` (PowerShell: `Copy-Item .env.example .env`)
   and replace the example passwords and
   `JWT_SECRET` with a random value of at least 32 characters.
2. `make up`
3. Open `http://localhost:8080`.
4. Gateway health: `http://localhost:3000/health`.
5. RabbitMQ management: `http://localhost:15672` using values from `.env`.
6. Prometheus: `http://localhost:9090`; Grafana: `http://localhost:3001` (credentials from `.env`).
7. Stop: `make down`.

The local admin account is created from `ADMIN_EMAIL` and `ADMIN_PASSWORD` in
`.env`. Customers can register from the storefront. Set
`MOCK_PAYMENT_FAILURE=true` in `.env` to make mock payments fail; set it back
to `false` for successful payments. Checkout requires confirmation of the demo
payment; it simulates payment and does not charge real money.

Commands:

```sh
make build
make up
make down
make test
make lint
make deploy
make logs
```

## Build and test

From the repository root, `npm install` installs the workspace dependencies,
`npm run lint` checks the JavaScript/JSX sources, and `npm test` runs the
frontend and service tests. `npm run build --workspace student-commerce-storefront`
builds the frontend. `make test` and `make lint`
install their required Node dependencies automatically.

Docker images use multi-stage builds and non-root users. Compose publishes the
frontend (`8080`), gateway (`3000`), RabbitMQ management (`15672`), Prometheus
(`9090`), Grafana (`3001`), and Loki (`3100`) ports.

## Kubernetes

Install an NGINX ingress controller and metrics-server. Create the Kubernetes
Secret before applying an overlay (use strong values; do not commit them):

```sh
kubectl create namespace ecommerce --dry-run=client -o yaml | kubectl apply -f -
kubectl -n ecommerce create secret generic ecommerce-secrets \
  --from-literal=POSTGRES_PASSWORD='<strong-password>' \
  --from-literal=MONGO_INITDB_ROOT_PASSWORD='<strong-password>' \
  --from-literal=REDIS_PASSWORD='<strong-password>' \
  --from-literal=RABBITMQ_DEFAULT_PASS='<strong-password>' \
  --from-literal=JWT_SECRET='<random-value-of-at-least-32-characters>' \
  --from-literal=ADMIN_PASSWORD='<strong-admin-password>' \
  --from-literal=GRAFANA_PASSWORD='<strong-grafana-password>'
kubectl apply -k deploy/kubernetes/overlays/dev
kubectl get all,pvc -n ecommerce
# For a production cluster, use the prod overlay instead of dev:
# kubectl apply -k deploy/kubernetes/overlays/prod
```

The example secret file is not applied by Kustomize. For production, create
the Secret with an approved secret manager or external-secrets integration.
The Kubernetes manifests use the public `shammu191/*` images. The CD workflow
publishes newer images to GHCR and switches to those during CI deployment;
make the GHCR packages public or configure an `imagePullSecret` for that
workflow. For another cluster DNS service IP, update `DNS_RESOLVER` in
`deploy/kubernetes/base/configmap.yaml` to the `kube-dns` Service IP (often
`10.96.0.10`). When forking the repository, update the image names in
`deploy/kubernetes/base/services.yaml` and the CD workflow.

## Seed data

`database/mongodb/seed.js` idempotently adds 36 sample products to MongoDB. Compose runs it when it initializes a fresh MongoDB data volume. For an existing volume, run `mongosh` with the connection string from `.env` and pass `database/mongodb/seed.js` as the script, or remove the local MongoDB volume with `docker compose -f deploy/compose/docker-compose.yml down -v` and start the stack again. PostgreSQL schema migrations create the users, orders, and payments tables without inserting seed rows.

## Troubleshooting

- **Port conflict:** change host ports in `deploy/compose/docker-compose.yml`.
- **Container exits:** inspect `docker compose -f deploy/compose/docker-compose.yml logs <service>`.
- **Database not ready:** wait for health checks; restart the dependent service.
- **Frontend cannot reach API:** verify gateway is on port 3000 and Nginx upstream names.
- **Kustomize build:** run `kubectl kustomize deploy/kubernetes/overlays/dev`.
- **Node dependency issue:** delete `node_modules` and reinstall only in the affected project folder.
- **Docker unavailable:** run frontend/service unit tests locally with Node 20+.
#jwebhdcjbcgjdhyvgq3wfreg
