FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund
FROM node:20-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY src ./src
COPY openapi.yaml ./openapi.yaml
RUN addgroup -S app && adduser -S app -G app
USER app
EXPOSE 3000
CMD ["node","src/index.js"]
