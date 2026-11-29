FROM node:26-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm@12.9.1
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @tcg/api build && pnpm --filter @tcg/facilitator build

FROM build AS api
WORKDIR /app/apps/api
USER node
CMD ["pnpm", "start"]

FROM build AS web-build
RUN pnpm --filter @tcg/web build

FROM web-build AS web
RUN chown -R node:node /app/apps/web/.next
WORKDIR /app/apps/web
USER node
CMD ["pnpm", "exec", "next", "start", "--hostname", "0.0.0.0"]
