#!/bin/bash

echo "Deploiement de l'application StrasFlow avec Docker"
IMAGE_NAME="stras-flow-map"
TAG="latest"
CONTAINER_NAME="stras-flow-container"
PORT=3000

echo "Nettoyage des conteneurs existants..."

if [ "$(docker ps -q -f name=${CONTAINER_NAME})" ]; then
    echo "Arret du conteneur existant..."
    docker stop ${CONTAINER_NAME}
fi

if [ "$(docker ps -aq -f name=${CONTAINER_NAME})" ]; then
    echo "Suppression du conteneur existant..."
    docker rm ${CONTAINER_NAME}
fi

echo ""
echo "Lancement du conteneur..."
docker run -d \
    -p ${PORT}:3000 \
    -p 4000:4000 \
    -v strasflow-db:/app/api/prisma \
    --name ${CONTAINER_NAME} \
    --restart=unless-stopped \
    ${IMAGE_NAME}:${TAG}

if [ $? -eq 0 ]; then
    echo "Application deployée avec succès !"
    echo ""
    echo "Application web accessible sur : http://localhost:${PORT}"
    echo "API accessible sur : http://localhost:4000"
    echo "Application accessible sur le reseau : http://$(hostname -I | awk '{print $1}'):${PORT}"
    echo ""
    echo "Etat du conteneur :"
    docker ps -f name=${CONTAINER_NAME} --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
    echo ""
    echo "Voir les logs en temps reel :"
    echo "   docker logs -f ${CONTAINER_NAME}"
    echo ""
    echo "Pour arreter l'application :"
    echo "   docker stop ${CONTAINER_NAME}"
else
    echo "Erreur lors du deploiement"
    exit 1
fi