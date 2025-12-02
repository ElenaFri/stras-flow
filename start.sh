#!/bin/sh

# Script de démarrage pour lancer l'API et le client web en parallèle

# Préparer la base de données
cd /app/api

# Exécuter les migrations
npx prisma migrate deploy

# Créer le dossier data s'il n'existe pas
mkdir -p data

# Seed seulement si la DB n'existe pas ou est vide
if [ ! -f "data/stras-flow.db" ] || [ ! -s "data/stras-flow.db" ]; then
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
