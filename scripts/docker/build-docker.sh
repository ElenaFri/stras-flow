#!/bin/bash

IMAGE_NAME="stras-flow-map"
TAG="latest"
CONTAINER_NAME="stras-flow-container"

echo "Construction de l'image Docker (API + Web)..."

# Se placer à la racine du projet
cd "$(dirname "$0")/../.."
PROJECT_ROOT=$(pwd)

echo "Projet racine: $PROJECT_ROOT"

# Créer un contexte de build temporaire
BUILD_CONTEXT="$PROJECT_ROOT/web"

echo "Copie de l'API dans le contexte de build..."
# Le Dockerfile utilisera COPY ../api, donc on doit builder depuis la racine
cd "$PROJECT_ROOT"

docker build -f web/Dockerfile -t ${IMAGE_NAME}:${TAG} .

if [ $? -eq 0 ]; then
    echo "Image Docker construite avec succès !"
    echo "Nom: ${IMAGE_NAME}:${TAG}"
    
    echo ""
    echo "Pour lancer l'application :"
    echo "   docker run -d -p 3000:3000 -p 4000:4000 --name ${CONTAINER_NAME} ${IMAGE_NAME}:${TAG}"
    echo ""
    echo "L'application sera accessible sur:"
    echo "   • Client web: http://localhost:3000"
    echo "   • API: http://localhost:4000"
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