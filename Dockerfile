FROM node:20-alpine AS base

# Install dependencies only when needed
FROM base AS deps
WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm install

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run build

RUN echo "=== Build Verification ===" && \
    ls -la .next/ && \
    if [ -f .next/BUILD_ID ]; then \
        echo "BUILD_ID: $(cat .next/BUILD_ID)"; \
    else \
        echo "ERROR: BUILD_ID not found!"; \
        exit 1; \
    fi

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/public ./public
COPY --from=builder /app/next.config.js ./
COPY --from=builder /app/app ./app
COPY --from=builder /app/components ./components
COPY --from=builder /app/lib ./lib
COPY --from=builder /app/styles ./styles
COPY --from=builder /app/hooks ./hooks
COPY --from=builder /app/.next /app/.next

RUN chown -R nextjs:nodejs /app

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN echo '#!/bin/sh' > /tmp/start.sh && \
    echo 'set -e' >> /tmp/start.sh && \
    echo 'if [ ! -d "/app/.next" ] || [ ! -f "/app/.next/BUILD_ID" ]; then' >> /tmp/start.sh && \
    echo '  echo "Building application..."' >> /tmp/start.sh && \
    echo '  npm run build' >> /tmp/start.sh && \
    echo 'fi' >> /tmp/start.sh && \
    echo 'exec npm start' >> /tmp/start.sh && \
    chmod +x /tmp/start.sh

CMD ["/bin/sh", "/tmp/start.sh"]
