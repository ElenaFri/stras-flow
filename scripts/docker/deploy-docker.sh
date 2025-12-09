#!/bin/bash

echo "Deploiement de l'application StrasFlow avec Docker"
IMAGE_NAME="stras-flow-map"
TAG="latest"
CONTAINER_NAME="stras-flow-container"
PORT=3000

echo "Nettoyage des conteneurs existants..."

# Forcer la suppression de tout conteneur avec ce nom (docker run ou docker-compose)
docker rm -f ${CONTAINER_NAME} 2>/dev/null && echo "Conteneur existant supprime" || echo "Aucun conteneur a supprimer"

echo ""
echo "Lancement via docker-compose..."
docker-compose up -d

if [ $? -eq 0 ]; then
    echo ""
    echo "Application deployée avec succès !"
    echo ""
    echo "Application web accessible sur : http://localhost:${PORT}"
    echo "API accessible sur : http://localhost:4000"
    echo "Documentation API : http://localhost:4000/api"
    echo "Application accessible sur le reseau : http://$(hostname -I | awk '{print $1}'):${PORT}"
    echo ""
    echo "Etat du conteneur :"
    docker ps -f name=${CONTAINER_NAME} --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
    echo ""
    echo "Voir les logs en temps reel :"
    echo "   docker logs -f ${CONTAINER_NAME}"
    echo ""
    echo "Pour arreter l'application :"
    echo "   docker-compose down"
else
    echo "Erreur lors du deploiement"
    exit 1
fi