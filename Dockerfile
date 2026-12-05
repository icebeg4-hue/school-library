FROM node:22-bookworm-slim

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev
RUN mkdir -p /app/data /app/uploads /app/private/pdfs /app/private/pdf-pages

ENV NODE_ENV=production
ENV PORT=3000
VOLUME ["/app/data", "/app/uploads", "/app/private/pdfs", "/app/private/pdf-pages"]
EXPOSE 3000
CMD ["node", "server.js"]
