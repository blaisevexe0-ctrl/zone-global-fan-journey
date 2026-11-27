# ZONÉ Global Fan Portal — TanStack Start (SSR) served by Nitro's Node server.
# The default build target is Cloudflare Workers, so the build stage pins
# NITRO_PRESET=node-server to emit .output/server/index.mjs.
FROM node:26-alpine AS build
RUN apk upgrade --no-cache
WORKDIR /app
ENV NITRO_PRESET=node-server
# No .dockerignore support here, so host node_modules/.output are removed and
# dependencies are reinstalled from the committed lockfile (musl, not glibc).
COPY . .
RUN rm -rf node_modules .output && npm ci --no-audit --no-fund && npm run build

FROM node:26-alpine
# The date keys the build cache so this layer installs today's OS fixes; AppJet keeps it current on deploy.
RUN echo "os-refresh 2026-11-27" && apk upgrade --no-cache
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0
ENV NITRO_PRESET=node-server
COPY --from=build /app/.output ./.output
RUN mkdir -p /app /home/appjet && chown -R 10001:10001 /app /home/appjet
ENV HOME=/home/appjet
USER 10001:10001
EXPOSE 3000
CMD ["node",".output/server/index.mjs"]
