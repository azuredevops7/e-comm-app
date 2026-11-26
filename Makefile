.PHONY: build up down test lint deploy logs

build:
	npm install
	npm --prefix apps/frontend run build
	docker compose -f deploy/compose/docker-compose.yml build

up:
	docker compose -f deploy/compose/docker-compose.yml up -d --build

down:
	docker compose -f deploy/compose/docker-compose.yml down

test:
	npm install
	npm test

lint:
	npm install
	npm run lint

deploy:
	kubectl apply -k deploy/kubernetes/overlays/dev

logs:
	docker compose -f deploy/compose/docker-compose.yml logs -f
