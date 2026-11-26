# Operations

## Deploy

CI builds the frontend and runs focused Node tests. CD publishes images to GHCR
and deploys the production overlay on pushes to `main`. Configure the GitHub
Actions `production` environment with a base64-encoded `KUBECONFIG` secret and
ensure the cluster can pull published GHCR images. Replace example Kubernetes
Secret values before production use.

Kustomize dev and prod overlays share the base. Product and order Deployments
scale through HPAs.

## Observability

Prometheus scrapes service `/metrics` routes. Grafana provisions the dashboard
and Prometheus/Loki data sources. Services emit JSON logs; the Kubernetes
Fluent Bit DaemonSet forwards container logs to Loki. For local Compose logs,
use `make logs`.
