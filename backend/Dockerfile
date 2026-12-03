FROM node:24-bookworm-slim AS dependencies
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev

FROM node:24-bookworm-slim
WORKDIR /app/backend
COPY --from=dependencies /app/backend/node_modules ./node_modules
COPY backend/package*.json ./
COPY backend/src ./src
COPY backend/scripts ./scripts
COPY frontend/package.json ../frontend/
COPY frontend/lib/cart.js frontend/lib/content-settings.js frontend/lib/order-contact.js frontend/lib/products.js frontend/lib/store.js frontend/lib/theme-config.js ../frontend/lib/
RUN mkdir -p /app/backend/uploads && chown node:node /app/backend/uploads
USER node
ENV HOST=0.0.0.0
EXPOSE 4000
CMD ["npm", "start"]
