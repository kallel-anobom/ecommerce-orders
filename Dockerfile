# ----------------------------
# STAGE 1 — BUILDER
# ----------------------------
FROM node:18 AS builder

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

RUN npm run build

# ----------------------------
# STAGE 2 — RUNTIME
# ----------------------------
FROM node:18-alpine AS runner

WORKDIR /app

COPY package*.json ./

RUN npm install --production

COPY --from=builder /app/dist ./dist

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["node", "dist/server.js"]
  