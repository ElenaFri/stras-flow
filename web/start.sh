#!/bin/sh

# Script de démarrage pour lancer l'API et le client web en parallèle

# Lancer l'API en arrière-plan
cd /app/api
node dist/server.js &
API_PID=$!

# Lancer le client web en arrière-plan
cd /app/web
npm run start &
WEB_PID=$!

# Attendre que les deux processus se terminent
wait $API_PID $WEB_PID
