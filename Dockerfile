# syntax=docker/dockerfile:1

FROM node:22-alpine AS builder
WORKDIR /app

ARG NEXT_PUBLIC_API_URL=https://api-v2.charghadhejab.com/api/v1
ARG NEXT_PUBLIC_SITE_URL=https://charghadhejab.com
ARG SERVER_API_URL=https://api-v2.charghadhejab.com/api/v1

COPY package.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/package.json
COPY apps/web/package.json ./apps/web/package.json
COPY apps/api/package.json ./apps/api/package.json

# Install WITH devDependencies (typescript, tailwindcss, postcss) BEFORE setting NODE_ENV=production
RUN --mount=type=cache,target=/root/.npm \
    npm ci --include=dev --no-audit --no-fund --prefer-offline --workspace=@charghad/shared --workspace=@charghad/web --include-workspace-root

ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    SERVER_API_URL=$SERVER_API_URL \
    STANDALONE_BUILD=1 \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production

COPY packages/shared ./packages/shared
COPY apps/web ./apps/web

RUN --mount=type=cache,target=/app/apps/web/.next/cache \
    npm run build --workspace=@charghad/shared \
 && npm run build --workspace=@charghad/web

FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    SERVER_API_URL=https://api-v2.charghadhejab.com/api/v1

RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/apps/web/public ./apps/web/public
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/static ./apps/web/.next/static

USER nextjs
EXPOSE 3000

CMD ["node", "apps/web/server.js"]
