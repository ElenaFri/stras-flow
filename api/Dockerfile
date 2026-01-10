# syntax=docker/dockerfile:1.4

# ========================================
# Stage 1: Build de l'API (Backend)
# ========================================
FROM node:22-alpine AS api-builder

WORKDIR /api

# Copier les fichiers de l'API (depuis le contexte racine)
COPY api/package*.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm config set registry https://registry.npmmirror.com && \
    npm ci --legacy-peer-deps --prefer-offline --no-audit

COPY api/tsconfig.json ./
COPY api/prisma ./prisma
COPY api/src ./src
# Ne copier que les fichiers nécessaires de public (pas les photos)
COPY api/public/*.html ./public/

# Définir DATABASE_URL pour Docker (utilisé par Prisma)
ENV DATABASE_URL="file:/app/api/data/stras-flow.db"

# Générer Prisma client et builder l'application
RUN --mount=type=cache,target=/root/.cache \
    npx prisma generate && \
    npm run build && \
    npx tsc prisma/seed.ts --outDir dist/prisma --esModuleInterop --resolveJsonModule --skipLibCheck

# ========================================
# Stage 2: Build du client web (Frontend)
# ========================================
FROM node:22-alpine AS web-builder

WORKDIR /web

# Dépendances de développement
COPY web/package*.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm config set registry https://registry.npmmirror.com && \
    npm ci --legacy-peer-deps --prefer-offline --no-audit

# Build du frontend (copier uniquement ce qui est nécessaire)
COPY web/tsconfig.json web/vite.config.ts web/react-router.config.ts ./
COPY web/app ./app
COPY web/public ./public
RUN --mount=type=cache,target=/web/node_modules/.vite \
    --mount=type=cache,target=/root/.cache \
    npm run build

# ========================================
# Stage 3: Image finale (Production)
# ========================================
FROM node:22-alpine

# Installer uniquement tini pour la gestion des processus
RUN apk add --no-cache tini && \
    rm -rf /var/cache/apk/*

WORKDIR /app

# ---- Copier l'API ----
COPY --from=api-builder /api/package*.json ./api/
COPY --from=api-builder /api/dist ./api/dist
COPY --from=api-builder /api/prisma ./api/prisma
COPY --from=api-builder /api/public ./api/public

# Installer uniquement les dépendances de production pour l'API
WORKDIR /app/api
RUN --mount=type=cache,target=/root/.npm \
    npm install --omit=dev --ignore-scripts --prefer-offline --no-audit

# Copier le Prisma Client déjà généré depuis le builder
COPY --from=api-builder /api/node_modules/.prisma ./node_modules/.prisma
COPY --from=api-builder /api/node_modules/@prisma/client ./node_modules/@prisma/client

WORKDIR /app

# ---- Copier le client web ----
COPY --from=web-builder /web/package*.json ./web/
COPY --from=web-builder /web/build ./web/build
COPY --from=web-builder /web/public ./web/public

# Installer uniquement les dépendances de production pour le web
WORKDIR /app/web
RUN --mount=type=cache,target=/root/.npm \
    npm install --omit=dev --legacy-peer-deps --ignore-scripts --prefer-offline --no-audit

WORKDIR /app

# Copier le script de démarrage
COPY start.sh /app/start.sh
RUN chmod +x /app/start.sh

# Nettoyer les fichiers inutiles dans node_modules (une seule passe optimisée)
RUN find /app -type f \( -name "*.md" -o -name "LICENSE*" -o -name "CHANGELOG*" -o -name "*.ts" ! -name "*.d.ts" \) -delete 2>/dev/null || true && \
    find /app -type d \( -name "test" -o -name "tests" -o -name "__tests__" -o -name "example" -o -name "examples" -o -name "benchmark" -o -name "docs" -o -name ".github" -o -name "coverage" -o -name "*-darwin-*" -o -name "*-win32-*" \) -prune -exec rm -rf {} + 2>/dev/null || true && \
    rm -rf /app/*/node_modules/.cache /app/*/.npm /root/.npm

# Changer propriétaire pour /app/api (nécessaire pour Prisma et la DB)
RUN mkdir -p /app/api/data && \
    chown -R node:node /app/api && \
    chmod -R 775 /app/api
USER node

# Exposer les ports (API: 4000, Web: 3000)
EXPOSE 3000 4000

# Variables d'environnement
ENV NODE_ENV=production
ENV PORT=3000
ENV API_URL=http://localhost:4000/api

# Utiliser tini et le script de démarrage
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["/app/start.sh"]
