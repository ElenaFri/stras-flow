# syntax=docker/dockerfile:1.4

# ========================================
# Stage 1: Dépendances API (Layer de cache)
# ========================================
FROM node:22-alpine AS api-deps

WORKDIR /api

# Copier UNIQUEMENT les fichiers de dépendances
# Cette layer sera mise en cache tant que package.json ne change pas
COPY api/package*.json ./

# Installation avec cache npm monté et partagé (BuildKit)
RUN --mount=type=cache,target=/root/.npm,sharing=locked \
    npm ci --legacy-peer-deps --prefer-offline --no-audit --no-fund

# ========================================
# Stage 2: Build de l'API (Backend)
# ========================================
FROM node:22-alpine AS api-builder

WORKDIR /api

# Copier node_modules depuis le stage précédent
COPY --from=api-deps /api/node_modules ./node_modules
COPY api/package*.json ./

# Copier le schema Prisma en premier (change moins souvent que le code)
COPY api/tsconfig.json ./
COPY api/prisma ./prisma

# Définir DATABASE_URL pour Docker (utilisé par Prisma)
ENV DATABASE_URL="file:/app/api/data/stras-flow.db"

# Générer Prisma client (avec cache)
RUN --mount=type=cache,target=/root/.cache,sharing=locked \
    npx prisma generate

# Copier le code source (change plus souvent)
COPY api/src ./src
COPY api/public/*.html ./public/

# Build de l'application
RUN --mount=type=cache,target=/root/.cache,sharing=locked \
    npm run build && \
    npx tsc prisma/seed.ts --outDir dist/prisma --esModuleInterop --resolveJsonModule --skipLibCheck

# ========================================
# Stage 3: Dépendances Web (Layer de cache)
# ========================================
FROM node:22-alpine AS web-deps

WORKDIR /web

# Copier UNIQUEMENT les fichiers de dépendances
COPY web/package*.json ./

# Installation avec cache npm monté
RUN --mount=type=cache,target=/root/.npm,sharing=locked \
    npm ci --legacy-peer-deps --prefer-offline --no-audit --no-fund

# ========================================
# Stage 4: Build du client web (Frontend)
# ========================================
FROM node:22-alpine AS web-builder

WORKDIR /web

# Copier node_modules depuis le stage précédent
COPY --from=web-deps /web/node_modules ./node_modules
COPY web/package*.json ./

# Copier les fichiers de configuration
COPY web/tsconfig.json web/vite.config.ts web/react-router.config.ts ./

# Copier le code source (web/public sera monté comme volume)
COPY web/app ./app

# Build avec cache Vite monté et partagé
RUN --mount=type=cache,target=/web/node_modules/.vite,sharing=locked \
    --mount=type=cache,target=/root/.cache,sharing=locked \
    npm run build

# ========================================
# Stage 5: Image finale (Production)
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
RUN --mount=type=cache,target=/root/.npm,sharing=locked \
    npm install --omit=dev --ignore-scripts --prefer-offline --no-audit --no-fund

# Copier le Prisma Client déjà généré depuis le builder
COPY --from=api-builder /api/node_modules/.prisma ./node_modules/.prisma
COPY --from=api-builder /api/node_modules/@prisma/client ./node_modules/@prisma/client

WORKDIR /app

# ---- Copier le client web ----
COPY --from=web-builder /web/package*.json ./web/
COPY --from=web-builder /web/build ./web/build
# Note: web/public sera monté comme volume au runtime

# Installer uniquement les dépendances de production pour le web
WORKDIR /app/web
RUN --mount=type=cache,target=/root/.npm,sharing=locked \
    npm install --omit=dev --legacy-peer-deps --ignore-scripts --prefer-offline --no-audit --no-fund

WORKDIR /app

# Copier le script de démarrage
COPY start.sh /app/start.sh

# Convertir les fins de ligne Windows -> Linux et rendre exécutable
RUN sed -i 's/\r$//' /app/start.sh && \
    chmod +x /app/start.sh

# Nettoyer les fichiers inutiles dans node_modules (une seule passe optimisée)
RUN find /app -type f \( -name "*.md" -o -name "LICENSE*" -o -name "CHANGELOG*" -o -name "*.ts" ! -name "*.d.ts" \) -delete 2>/dev/null || true && \
    find /app -type d \( -name "test" -o -name "tests" -o -name "__tests__" -o -name "example" -o -name "examples" -o -name "benchmark" -o -name "docs" -o -name ".github" -o -name "coverage" -o -name "*-darwin-*" -o -name "*-win32-*" \) -prune -exec rm -rf {} + 2>/dev/null || true && \
    rm -rf /app/*/node_modules/.cache /app/*/.npm /root/.npm

# Changer propriétaire pour /app/api (nécessaire pour Prisma et la DB)
RUN mkdir -p /app/api/data /app/api/public/photos && \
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
