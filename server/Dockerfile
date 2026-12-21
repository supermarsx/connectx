FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY server/package.json server/
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*
RUN npm ci --workspace=server --workspace=shared
COPY shared/ shared/
COPY server/ server/
RUN npm run build --workspace=server \
    && npm prune --omit=dev --workspace=server --workspace=shared \
    && mkdir -p server/node_modules

FROM node:22-slim
WORKDIR /app
COPY --from=build /app/package.json /app/package-lock.json ./
COPY --from=build /app/node_modules/ node_modules/
COPY --from=build /app/shared/package.json shared/
COPY --from=build /app/shared/dist/ shared/dist/
COPY --from=build /app/server/package.json server/
COPY --from=build /app/server/node_modules/ server/node_modules/
COPY --from=build /app/server/dist/ server/dist/
RUN mkdir /app/data && chown node:node /app/data
USER node
ENV NODE_ENV=production DB_PROVIDER=sqlite SQLITE_PATH=/app/data/connectx.db
EXPOSE 3001
CMD ["node", "server/dist/index.js"]
