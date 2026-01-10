#!/bin/sh

# Script de démarrage pour lancer l'API et le client web en parallèle

# Préparer la base de données
cd /app/api

# Créer le dossier data s'il n'existe pas
mkdir -p /app/api/data

# Vérifier si c'est le premier déploiement (DB n'existe pas)
DB_FILE="/app/api/data/stras-flow.db"
FIRST_DEPLOY=false

if [ ! -f "$DB_FILE" ]; then
    echo "Premier déploiement - la base de données sera initialisée avec des données de seed"
    FIRST_DEPLOY=true
fi

# Générer le client Prisma et exécuter les migrations
npx prisma generate
npx prisma migrate deploy

# Seed uniquement au premier déploiement
if [ "$FIRST_DEPLOY" = true ]; then
    echo "Seed de la base de données..."
    npx prisma db seed
else
    echo "Base de données existante, seed ignoré"
fi

# Lancer l'API en arrière-plan
node dist/src/server.js &
API_PID=$!

# Lancer le client web en arrière-plan
cd /app/web
npm run start &
WEB_PID=$!

# Attendre que les deux processus se terminent
wait $API_PID $WEB_PID
