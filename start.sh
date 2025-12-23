#!/bin/sh

# Script de démarrage pour lancer l'API et le client web en parallèle

# Préparer la base de données
cd /app/api

# Exécuter les migrations
npx prisma migrate deploy

# Créer le dossier data s'il n'existe pas
mkdir -p /app/api/data

# Seed seulement si la DB n'a pas encore de données
# Vérifier si la table Event existe et contient des données
EVENT_COUNT=$(sqlite3 /app/api/data/stras-flow.db "SELECT COUNT(*) FROM Event;" 2>/dev/null || echo "0")

if [ "$EVENT_COUNT" = "0" ]; then
    echo "Seed de la base de données..."
    npx prisma db seed
else
    echo "Base de données existante avec $EVENT_COUNT événement(s), seed ignoré"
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
