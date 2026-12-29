FROM node:24-alpine

WORKDIR /app
# Default production agar deploy tanpa variabel gagal tertutup (kata sandi
# demo tidak aktif); Docker Compose lokal menimpanya menjadi development.
ENV NODE_ENV=production \
    PORT=3000 \
    PRODUCT_CONFIG=backend/config/products/kampus.json \
    DB_FILE=/app/data/kampus.db \
    BACKUP_DIR=/app/backups

COPY package.json ./
COPY backend ./backend
COPY frontend ./frontend
COPY scripts ./scripts

RUN mkdir -p /app/data /app/backups && chown -R node:node /app
USER node

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/product').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "backend/src/server.js"]
