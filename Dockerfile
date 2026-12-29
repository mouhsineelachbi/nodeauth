FROM node:24-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY client/package.json client/package-lock.json ./client/
RUN cd client && npm ci

COPY . .

EXPOSE 3000

RUN npm run build

CMD ["node", "dist/server.js"]
