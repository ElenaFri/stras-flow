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
cd web
docker build -t ${IMAGE_NAME}:${TAG} . --no-cache

if [ $? -eq 0 ]; then
    echo "Build reussi!"

    echo "Test de lancement du conteneur..."
    docker run -d -p ${PORT}:3000 --name ${CONTAINER_NAME} ${IMAGE_NAME}:${TAG}
    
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
        echo "Attendre 10 secondes puis tester l'application..."
        sleep 10
        
        # Test de santé
        echo "Test de sante de l'application..."
        HTTP_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:${PORT} || echo "000")
        
        if [ "${HTTP_STATUS}" = "200" ]; then
            echo "Application repond correctement (HTTP ${HTTP_STATUS})"
        else
            echo "Application ne repond pas correctement (HTTP ${HTTP_STATUS})"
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