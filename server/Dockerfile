FROM node:24-alpine AS client-build

WORKDIR /app

COPY client/package.json client/package-lock.json ./
RUN npm ci

COPY client/ ./
RUN npm run build

FROM node:24-alpine

WORKDIR /app

COPY server/package.json server/package-lock.json ./server/
RUN npm ci --prefix server

COPY server/ ./server/
COPY --from=client-build /app/dist/client/browser ./client/dist/client/browser/

EXPOSE 3000

RUN npm run build:server --prefix server

CMD ["node", "server/dist/server.js"]
