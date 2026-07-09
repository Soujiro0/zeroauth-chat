# ==========================================
# Stage 1: Build the React/Vite Client
# ==========================================
FROM node:22-bookworm-slim AS client-builder

WORKDIR /app/client

# Copy lockfiles and package.json for deterministic client caching
COPY client/package*.json ./
RUN npm ci

# Copy remaining client source and build production bundle
COPY client/ ./
RUN npm run build

# ==========================================
# Stage 2: Production Server Runner
# ==========================================
FROM node:22-bookworm-slim AS runner

WORKDIR /app

# Install ffmpeg (required by fluent-ffmpeg for audio/video processing) and curl (for healthchecks)
RUN apt-get update && \
    apt-get install -y --no-install-recommends ffmpeg curl && \
    rm -rf /var/lib/apt/lists/*

# Copy root lockfiles and package.json, then install only production dependencies
COPY package*.json ./
RUN npm ci --omit=dev

# Copy backend server source code and configuration
COPY server.js ./
COPY config/ ./config/
COPY controllers/ ./controllers/
COPY middlewares/ ./middlewares/
COPY models/ ./models/
COPY routes/ ./routes/
COPY sockets/ ./sockets/
COPY migrations/ ./migrations/

# Copy built frontend assets from Stage 1
COPY --from=client-builder /app/client/dist ./client/dist

# Ensure upload directories exist with proper non-root permissions
RUN mkdir -p uploads public/uploads && \
    chown -R node:node /app

# Switch to non-root user for enhanced container security
USER node

# Expose backend port
EXPOSE 5000

ENV PORT=5000
ENV NODE_ENV=production

# Start the application
CMD ["node", "server.js"]
