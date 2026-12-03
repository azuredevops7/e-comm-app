FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund
FROM node:20-alpine
ENV NODE_ENV=production
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app
COPY --from=deps /app/node_modules ./node_modules
COPY --chown=app:app src ./src
COPY --chown=app:app openapi.yaml ./openapi.yaml
RUN chmod -R u+rX /app/src && chmod u+r /app/openapi.yaml
USER app
EXPOSE 3000
CMD ["node","src/index.js"]

#=========================
#cd ~/e-comm-app/services/user-service
#docker build -t user-service .
#export JWT_SECRET="$(openssl rand -hex 32)"
#
#