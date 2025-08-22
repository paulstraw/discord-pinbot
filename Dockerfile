# Multi-stage, production-ready image for Node 20 + TypeScript app
# Final image runs as non-root and includes only compiled JS and production deps.

# ---------------------
# 1) Deps (production-only)
# ---------------------
FROM node:20-alpine AS deps
WORKDIR /app

# Install only production dependencies for the final image, cached via lockfile
COPY package*.json ./
RUN npm ci --omit=dev \
  && cp -R node_modules /prod_node_modules

# ---------------------
# 2) Build (dev deps + compile TS)
# ---------------------
FROM node:20-alpine AS build
WORKDIR /app

# Install full deps (including dev) to compile TS
COPY package*.json ./
RUN npm ci

# Copy source and build
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ---------------------
# 3) Runner (minimal runtime)
# ---------------------
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

# Copy only what's needed at runtime
COPY --chown=node:node package*.json ./
COPY --from=deps --chown=node:node /prod_node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist

# Run as non-root user provided by the base image
USER node

# No ports are exposed; the bot connects out to Discord Gateway.
ENTRYPOINT ["node","dist/index.js"]

