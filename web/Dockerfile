# ========================================
# Stage 1: Build de l'API (Backend)
# ========================================
FROM node:22-alpine AS api-builder

WORKDIR /api

# Copier les fichiers de l'API (depuis le contexte racine)
COPY api/package*.json ./
RUN npm ci

COPY api/tsconfig.json ./
COPY api/prisma ./prisma
COPY api/src ./src

# Générer Prisma client et builder
RUN npx prisma generate
RUN npm run build

# Nettoyer après le build
RUN npm prune --production && \
    npm cache clean --force && \
    rm -rf src tsconfig.json

# ========================================
# Stage 2: Build du client web (Frontend)
# ========================================
FROM node:22-alpine AS web-builder

WORKDIR /web

# Dépendances de développement
COPY web/package*.json ./
RUN npm ci --legacy-peer-deps && \
    npm cache clean --force

# Build du frontend
COPY web/ ./
RUN npm run build && \
    rm -rf app tests coverage types

# ========================================
# Stage 3: Image finale (Production)
# ========================================
FROM node:22-alpine

# Installer tini et sqlite pour une meilleure gestion des processus et vérification de la base de données
RUN apk add --no-cache tini sqlite && rm -rf /var/cache/apk/*

# Créer un utilisateur non-root
RUN addgroup -g 1001 -S nodejs && \
    adduser -S appuser -u 1001

WORKDIR /app

# ---- Copier l'API ----
COPY --from=api-builder /api/package*.json ./api/
COPY --from=api-builder /api/node_modules ./api/node_modules
COPY --from=api-builder /api/dist ./api/dist
COPY --from=api-builder /api/prisma ./api/prisma
COPY api/.env ./api/.env

# ---- Copier le client web ----
COPY --from=web-builder /web/package*.json ./web/
# Installer uniquement les dépendances de production pour le web
WORKDIR /app/web
RUN npm ci --omit=dev --legacy-peer-deps && \
    npm cache clean --force
COPY --from=web-builder /web/build ./build
COPY --from=web-builder /web/public ./public
WORKDIR /app

# Copier le script de démarrage
COPY web/start.sh /app/start.sh
RUN chmod +x /app/start.sh

# Changer de propriétaire (sélectif pour éviter de traiter node_modules)
RUN chown -R appuser:nodejs /app/api/dist /app/api/prisma /app/web/build /app/start.sh && \
    chown appuser:nodejs /app/api/.env
USER appuser

# Exposer les ports (API: 4000, Web: 3000)
EXPOSE 3000 4000

# Variables d'environnement
ENV NODE_ENV=production
ENV PORT=3000
ENV API_URL=http://localhost:4000/api

# Utiliser tini et le script de démarrage
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["/app/start.sh"]