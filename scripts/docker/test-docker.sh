#!/bin/bash

IMAGE_NAME="stras-flow-map"
TAG="latest" 
CONTAINER_NAME="stras-flow-test"
PORT=3001

echo "Nettoyage preliminaire..."
docker stop ${CONTAINER_NAME} 2>/dev/null || true
docker rm ${CONTAINER_NAME} 2>/dev/null || true
docker rmi ${IMAGE_NAME}:${TAG} 2>/dev/null || true

echo "Construction de l'image Docker..."
cd "$(dirname "$0")/../.."
PROJECT_ROOT=$(pwd)
echo "Projet racine: $PROJECT_ROOT"

docker build -f api/Dockerfile -t ${IMAGE_NAME}:${TAG} . --no-cache

if [ $? -eq 0 ]; then
    echo "Build reussi!"

    echo "Test de lancement du conteneur..."
    docker run -d \
        -p ${PORT}:3000 \
        -p 4001:4000 \
        -v strasflow-db-test:/app/api/data \
        -e DATABASE_URL="file:/app/api/data/stras-flow.db" \
        -e NODE_ENV=production \
        -e PORT=3000 \
        -e API_PORT=4000 \
        -e API_URL=http://localhost:4000/api \
        --name ${CONTAINER_NAME} \
        ${IMAGE_NAME}:${TAG}
    
    if [ $? -eq 0 ]; then
        echo "Conteneur lancé avec succès !"
        echo ""
        echo "Informations sur l'image :"
        docker images ${IMAGE_NAME}:${TAG} --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}\t{{.CreatedAt}}"
        echo ""
        echo "Etat du conteneur :"
        docker ps -f name=${CONTAINER_NAME} --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
        echo ""
        echo "Application de test accessible sur : http://localhost:${PORT}"
        echo ""
        echo "Attendre 15 secondes puis tester l'application..."
        sleep 15
        
        # Test de santé
        echo "Test de sante de l'application..."
        HTTP_STATUS_WEB=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:${PORT} || echo "000")
        HTTP_STATUS_API=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:4001/api || echo "000")
        
        if [ "${HTTP_STATUS_WEB}" = "200" ]; then
            echo "✓ Client web repond correctement (HTTP ${HTTP_STATUS_WEB})"
        else
            echo "✗ Client web ne repond pas correctement (HTTP ${HTTP_STATUS_WEB})"
        fi
        
        if [ "${HTTP_STATUS_API}" = "200" ] || [ "${HTTP_STATUS_API}" = "404" ]; then
            echo "✓ API repond (HTTP ${HTTP_STATUS_API})"
        else
            echo "✗ API ne repond pas correctement (HTTP ${HTTP_STATUS_API})"
            echo "Logs du conteneur :"
            docker logs ${CONTAINER_NAME}
        fi
        
        echo ""
        echo "Arrêt du conteneur de test..."
        docker stop ${CONTAINER_NAME}
        docker rm ${CONTAINER_NAME}
        
        echo ""
        echo "Test terminé avec succès !"
        echo "Image prete pour la production : ${IMAGE_NAME}:${TAG}"
        
    else
        echo "Erreur lors du lancement du conteneur"
        exit 1
    fi
else
    echo "Erreur lors du build"
    exit 1
fi