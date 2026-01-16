# Unified Dockerfile for Quartz Control Center
# Single container running both API (Express) and Web (Next.js)

# ============== Build Stage ==============
FROM node:20-slim AS builder

WORKDIR /app

# Copy workspace configuration
COPY package*.json ./
COPY apps/api/package*.json ./apps/api/
COPY apps/web/package*.json ./apps/web/

# Install all dependencies
RUN npm ci

# Copy source code
COPY apps/api ./apps/api
COPY apps/web ./apps/web
COPY tsconfig.json ./

# Build API
WORKDIR /app/apps/api
RUN npm run build

# Build Web (Next.js standalone mode)
WORKDIR /app/apps/web
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ============== Production Stage ==============
FROM node:20-slim AS runner

WORKDIR /app

# Install required packages for better-sqlite3
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Create data directory for SQLite
RUN mkdir -p /data && chown -R node:node /data

# Copy API
COPY --from=builder /app/apps/api/package*.json ./api/
COPY --from=builder /app/apps/api/dist ./api/dist
COPY --from=builder /app/apps/api/node_modules ./api/node_modules

# Copy Web (Next.js standalone)
COPY --from=builder /app/apps/web/public ./web/public
COPY --from=builder /app/apps/web/.next/standalone ./web/
COPY --from=builder /app/apps/web/.next/static ./web/.next/static

# Copy startup script
COPY deploy/start.sh /app/start.sh
RUN chmod +x /app/start.sh

# Switch to non-root user
USER node

# Environment variables
ENV DATA_DIR=/data
ENV API_PORT=3001
ENV WEB_PORT=3000
ENV CORS_ORIGIN=http://localhost:3000

# Expose ports
EXPOSE 3000 3001

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3001/api/health', (r) => process.exit(r.statusCode === 200 ? 0 : 1))"

# Start both services
CMD ["/app/start.sh"]
