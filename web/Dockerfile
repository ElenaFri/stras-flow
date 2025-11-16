FROM node:20-alpine AS development-dependencies-env
COPY . /app
WORKDIR /app
RUN npm ci --legacy-peer-deps

FROM node:20-alpine AS production-dependencies-env
COPY ./package.json package-lock.json /app/
WORKDIR /app
RUN npm ci --omit=dev --legacy-peer-deps

FROM node:20-alpine AS build-env
COPY . /app/
COPY --from=development-dependencies-env /app/node_modules /app/node_modules
WORKDIR /app
RUN npm run build

FROM node:20-alpine
# Installer des dépendances système pour une meilleure performance
RUN apk add --no-cache \
    tini \
    && rm -rf /var/cache/apk/*

# Créer un utilisateur non-root pour la sécurité
RUN addgroup -g 1001 -S nodejs
RUN adduser -S reactapp -u 1001

# Copier les fichiers
COPY ./package.json package-lock.json /app/
COPY --from=production-dependencies-env /app/node_modules /app/node_modules
COPY --from=build-env /app/build /app/build

# Créer le répertoire pour les fichiers publics (données OSM et tuiles)
RUN mkdir -p /app/public
COPY --from=build-env /app/public /app/public

WORKDIR /app

# Changer de propriétaire
RUN chown -R reactapp:nodejs /app
USER reactapp

# Exposer le port
EXPOSE 3000

# Utiliser tini comme init process pour une meilleure gestion des signaux
ENTRYPOINT ["/sbin/tini", "--"]

# Variables d'environnement pour la production
ENV NODE_ENV=production
ENV PORT=3000

# Démarrer l'appli
CMD ["npm", "run", "start"]