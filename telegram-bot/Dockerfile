FROM node:22-alpine

WORKDIR /app

# Зависимости ставим в слой образа: код монтируется томом, node_modules — нет.
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .

CMD ["npm", "run", "bot"]
