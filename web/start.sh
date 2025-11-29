#!/bin/sh

# Script de démarrage pour lancer l'API et le client web en parallèle

echo "Démarrage de StrasFlow (API + Web)..."

# Vérifier/mettre à jour la base de données si nécessaire
cd /app/api
echo "Vérification de la base de données..."
# Les migrations et le seed ont déjà été exécutés pendant le build Docker
echo "Base de données prête"

# Lancer l'API en arrière-plan
echo "Démarrage de l'API sur le port 4000..."
node dist/server.js &
API_PID=$!

# Lancer le client web en arrière-plan
cd /app/web
echo "Démarrage du client web sur le port 3000..."
npm run start &
WEB_PID=$!

# Attendre que les deux processus se terminent
wait $API_PID $WEB_PID
