FROM node:24-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

EXPOSE 3000

RUN npm run build:server

CMD ["node", "dist/server.js"]
