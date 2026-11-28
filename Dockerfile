FROM node:22-alpine AS builder
WORKDIR /app

# Copy workspace manifests
COPY package.json ./
COPY core/package.json ./core/
COPY server/package.json ./server/
COPY client/package.json ./client/

RUN npm install

# Copy source code
COPY core ./core
COPY server ./server
COPY client ./client

# Build core, generate Prisma client, build server and client
RUN npm run build:core \
 && npm --workspace=server run db:generate \
 && npm run build:server \
 && npm run build:client

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY package.json ./
COPY core/package.json ./core/
COPY server/package.json ./server/
COPY client/package.json ./client/

RUN npm install --omit=dev

COPY --from=builder /app/core/dist ./core/dist
COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/server/prisma ./server/prisma
COPY --from=builder /app/server/knowledge-base.md ./server/knowledge-base.md
COPY --from=builder /app/client/dist ./client/dist

RUN npm --workspace=server run db:generate

EXPOSE 3001
CMD ["sh", "-c", "npx --workspace=server prisma db push && node server/dist/index.js"]
