# ========================================
# Stage 1: Build de l'API (Backend)
# ========================================
FROM node:22-alpine AS api-builder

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
    echo "Vérification du seed..."

# Nettoyer le cache
RUN rm -rf /root/.npm /tmp/*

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

# Nettoyer le cache
RUN rm -rf /root/.npm /tmp/*

# ========================================
# Stage 3: Image finale (Production)
# ========================================
FROM node:22-alpine

# Installer tini et sqlite pour une meilleure gestion des processus et vérification de la base de données
RUN apk add --no-cache tini sqlite && rm -rf /var/cache/apk/*

# Créer un utilisateur non-root avec UID 1000 pour correspondre à l'utilisateur hôte
RUN addgroup -g 1000 -S nodejs && \
    adduser -S appuser -u 1000

WORKDIR /app

# ---- Copier l'API ----
COPY --from=api-builder /api/package*.json ./api/
COPY --from=api-builder /api/dist ./api/dist
COPY --from=api-builder /api/prisma ./api/prisma
COPY --from=api-builder /api/.env ./api/.env
COPY --from=api-builder /api/public ./api/public

# Installer uniquement les dépendances de production pour l'API
WORKDIR /app/api
RUN npm install --omit=dev --ignore-scripts && \
    rm -rf /root/.npm /tmp/*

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
RUN npm install --omit=dev --legacy-peer-deps --ignore-scripts && \
    rm -rf /root/.npm /tmp/*

WORKDIR /app

# Copier le script de démarrage
COPY web/start.sh /app/start.sh
RUN chmod +x /app/start.sh

# Nettoyer les fichiers inutiles dans node_modules
RUN find /app/node_modules -name "*.md" -type f -delete 2>/dev/null || true && \
    find /app/node_modules -name "LICENSE*" -type f -delete 2>/dev/null || true && \
    find /app/node_modules -name "CHANGELOG*" -type f -delete 2>/dev/null || true && \
    find /app/node_modules -type d -name "test" -exec rm -rf {} + 2>/dev/null || true && \
    find /app/node_modules -type d -name "tests" -exec rm -rf {} + 2>/dev/null || true && \
    find /app/node_modules -type d -name "__tests__" -exec rm -rf {} + 2>/dev/null || true && \
    find /app/node_modules -type d -name "example" -exec rm -rf {} + 2>/dev/null || true && \
    find /app/node_modules -type d -name "examples" -exec rm -rf {} + 2>/dev/null || true && \
    find /app/node_modules -type d -name "benchmark" -exec rm -rf {} + 2>/dev/null || true && \
    find /app/node_modules -type d -name "docs" -exec rm -rf {} + 2>/dev/null || true && \
    find /app/node_modules -type d -name "*-darwin-*" -exec rm -rf {} + 2>/dev/null || true && \
    find /app/node_modules -type d -name "*-win32-*" -exec rm -rf {} + 2>/dev/null || true

# Supprimer les gros packages de dev qui ne servent plus après le build
RUN rm -rf /app/api/node_modules/typescript \
           /app/api/node_modules/@typescript-eslint \
           /app/api/node_modules/eslint \
           /app/api/node_modules/ts-node-dev \
           /app/web/node_modules/typescript \
           /app/web/node_modules/@typescript-eslint \
           /app/web/node_modules/eslint \
           /app/web/node_modules/prettier \
           /app/web/node_modules/vite \
           /app/web/node_modules/@vitejs \
           /app/web/node_modules/vitest \
           /app/web/node_modules/@vitest \
           /app/web/node_modules/jsdom \
           /app/web/node_modules/@testing-library \
           2>/dev/null || true

# Changer de propriétaire (sélectif pour éviter de traiter node_modules)
RUN chown -R appuser:nodejs /app/api/dist /app/web/build /app/start.sh && \
    chown appuser:nodejs /app/api/.env && \
    chmod -R 775 /app/api/prisma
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
