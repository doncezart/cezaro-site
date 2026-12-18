# syntax=docker/dockerfile:1.7
# ───────────────────────────────────────────────────────────────────────────
# Multi-stage build for ceza.ro (SvelteKit + adapter-node)
# Final image runs as non-root, contains ffmpeg/ffprobe, and starts `node build`.
# ───────────────────────────────────────────────────────────────────────────

# ── 1. Dependencies (cached layer) ─────────────────────────────────────────
FROM node:22-bookworm-slim AS deps
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10 --activate
COPY package.json pnpm-lock.yaml .npmrc ./
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

# ── 2. Build ───────────────────────────────────────────────────────────────
FROM node:22-bookworm-slim AS builder
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10 --activate
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build && pnpm prune --prod

# ── 3. Runtime ─────────────────────────────────────────────────────────────
FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0
ENV BODY_SIZE_LIMIT=524288000
ENV DATA_DIR=/data

# ffmpeg/ffprobe are required by media-preview and audio-service; curl lets
# a host-side health check (e.g. Coolify's) probe /healthz.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg tini ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*

# Drop privileges.
RUN groupadd -r app && useradd -r -g app -d /app -s /usr/sbin/nologin app \
    && mkdir -p /data \
    && chown -R app:app /app /data
USER app

COPY --from=builder --chown=app:app /app/build ./build
COPY --from=builder --chown=app:app /app/node_modules ./node_modules
COPY --from=builder --chown=app:app /app/package.json ./package.json
# Seed for first-run hydration into $DATA_DIR (then read/written there)
COPY --from=builder --chown=app:app /app/src/lib/data ./src/lib/data

VOLUME ["/data"]
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "build"]
