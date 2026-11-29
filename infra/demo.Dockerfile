FROM node:26-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm@12.9.1
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @tcg/api build && pnpm --filter @tcg/facilitator build
# Synology의 빌드 컨텍스트 파일 권한을 런타임 사용자에 맞춰 정규화한다.
RUN chown -R node:node /app && chmod -R u+rwX,go+rX /app

FROM build AS api
WORKDIR /app/apps/api
USER node
RUN pnpm exec tsx --version
CMD ["pnpm", "start"]

FROM build AS web-build
RUN pnpm --filter @tcg/web build

FROM web-build AS web
RUN chown -R node:node /app/apps/web/.next && chmod -R u+rwX,go+rX /app/apps/web/.next
WORKDIR /app/apps/web
USER node
RUN pnpm exec next --version
CMD ["pnpm", "exec", "next", "start", "--hostname", "0.0.0.0"]
