# ========================================
# Stage 1: Build de l'API (Backend)
# ========================================
FROM node:22-alpine AS api-builder

# Installer sqlite pour vérifier le seed
RUN apk add --no-cache sqlite

WORKDIR /api

# Copier les fichiers de l'API (depuis le contexte racine)
COPY api/package*.json ./
RUN npm install

COPY api/tsconfig.json ./
COPY api/prisma ./prisma
COPY api/src ./src
COPY api/public ./public
COPY api/.env ./.env

# Générer Prisma client
RUN npx prisma generate

# Builder l'application d'abord (avant le seed pour éviter les conflits)
RUN npm run build

# Créer la base de données et exécuter les migrations
RUN npx prisma migrate deploy

# Exécuter le seed pour peupler la base de données
RUN npx prisma db seed && \
    echo "Vérification du seed..." && \
    sqlite3 prisma/dev.db "SELECT COUNT(*) as 'Equipment Types' FROM EquipmentType; SELECT COUNT(*) as 'Points of Interest' FROM PointOfInterest;"

# ========================================
# Stage 2: Build du client web (Frontend)
# ========================================
FROM node:22-alpine AS web-builder

WORKDIR /web

# Dépendances de développement
COPY web/package*.json ./
RUN npm ci --legacy-peer-deps

# Build du frontend
COPY web/ ./
RUN npm run build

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
COPY --from=api-builder /api/.env ./api/.env
COPY --from=api-builder /api/public ./api/public

# ---- Copier le client web ----
COPY --from=web-builder /web/package*.json ./web/
COPY --from=web-builder /web/node_modules ./web/node_modules
COPY --from=web-builder /web/build ./web/build
COPY --from=web-builder /web/public ./web/public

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
