#!/bin/bash

IMAGE_NAME="stras-flow-map"
TAG="latest"
CONTAINER_NAME="stras-flow-container"

echo "Construction de l'image Docker..."
cd web

docker build -t ${IMAGE_NAME}:${TAG} .

if [ $? -eq 0 ]; then
    echo "Image Docker construite avec succès !"
    echo "Nom: ${IMAGE_NAME}:${TAG}"
    
    echo ""
    echo "Pour lancer l'application :"
    echo "   docker run -d -p 3000:3000 --name ${CONTAINER_NAME} ${IMAGE_NAME}:${TAG}"
    echo ""
    echo "L'application sera accessible sur: http://localhost:3000"
    echo ""
    echo "Commandes utiles :"
    echo "   • Voir les logs: docker logs ${CONTAINER_NAME}"
    echo "   • Arreter: docker stop ${CONTAINER_NAME}"
    echo "   • Supprimer: docker rm ${CONTAINER_NAME}"
    echo "   • Redemarrer: docker restart ${CONTAINER_NAME}"
    echo ""
    echo "Taille de l'image :"
    docker images ${IMAGE_NAME}:${TAG}
else
    echo "Erreur lors de la construction de l'image Docker"
    exit 1
fi