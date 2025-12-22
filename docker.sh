#!/bin/bash

# Script de déploiement pour StrasFlow
# Usage: ./docker.sh [install|build|test|deploy|stop|clean|logs]

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DOCKER_SCRIPTS_DIR="${SCRIPT_DIR}/scripts/docker"

IMAGE_NAME="stras-flow-map"
TAG="latest"
CONTAINER_NAME="stras-flow-container"
PORT=3000

show_help() {
    echo "StrasFlow - Gestionnaire Docker"
    echo "==============================="
    echo ""
    echo "Usage: ./docker.sh [commande]"
    echo ""
    echo "Commandes disponibles:"
    echo "  install    - Installer les dépendances (Docker, Docker Compose)"
    echo "  build      - Construire l'image Docker"
    echo "  test       - Construire et tester l'application"
    echo "  deploy     - Déployer l'application en production"
    echo "  stop       - Arrêter l'application"
    echo "  clean      - Nettoyer les images et conteneurs (préserve les données)"
    echo "  logs       - Afficher les logs de l'application"
    echo "  status     - Voir l'état de l'application"
    echo "  help       - Afficher cette aide"
    echo ""
    echo "Exemples:"
    echo "  ./docker.sh install    # Première installation"
    echo "  ./docker.sh build      # Construire l'image"
    echo "  ./docker.sh deploy     # Déployer"
    echo "  ./docker.sh logs       # Consulter les logs"
    echo ""
    echo "Notes:"
    echo "  - La base de données est persistée dans le volume stras-flow_stras-flow-db"
    echo "  - Pour supprimer aussi les données : docker volume rm stras-flow_stras-flow-db"
    echo ""
}

check_scripts() {
    local required_scripts=("install-deps.sh" "build-docker.sh" "test-docker.sh" "deploy-docker.sh")
    
    for script in "${required_scripts[@]}"; do
        if [ ! -f "${DOCKER_SCRIPTS_DIR}/${script}" ]; then
            echo "Erreur : Script manquant ${DOCKER_SCRIPTS_DIR}/${script}"
            exit 1
        fi
    done
}


install_deps() {
    echo "Installation des dépendances..."
    chmod +x "${DOCKER_SCRIPTS_DIR}/install-deps.sh"
    "${DOCKER_SCRIPTS_DIR}/install-deps.sh"
}

build_image() {
    echo "Construction de l'image Docker..."
    chmod +x "${DOCKER_SCRIPTS_DIR}/build-docker.sh"
    "${DOCKER_SCRIPTS_DIR}/build-docker.sh"
}

test_app() {
    echo "Test de l'application..."
    chmod +x "${DOCKER_SCRIPTS_DIR}/test-docker.sh"
    "${DOCKER_SCRIPTS_DIR}/test-docker.sh"
}

deploy_app() {
    echo "Déploiement de l'application..."
    chmod +x "${DOCKER_SCRIPTS_DIR}/deploy-docker.sh"
    "${DOCKER_SCRIPTS_DIR}/deploy-docker.sh"
}

stop_app() {
    echo "Arrêt de l'application..."
    
    if [ "$(docker ps -q -f name=${CONTAINER_NAME})" ]; then
        docker stop ${CONTAINER_NAME}
        echo "Application arrêtée"
    else
        echo "Aucune application en cours d'exécution"
    fi
}

clean_docker() {
    echo "Nettoyage Docker..."

    if [ "$(docker ps -aq -f name=${CONTAINER_NAME})" ]; then
        docker stop ${CONTAINER_NAME} 2>/dev/null || true
        docker rm ${CONTAINER_NAME} 2>/dev/null || true
        echo "Conteneur supprimé"
    fi

    if [ "$(docker images -q ${IMAGE_NAME}:${TAG})" ]; then
        docker rmi ${IMAGE_NAME}:${TAG} 2>/dev/null || true
        echo "Image supprimée"
    fi

    # Nettoyage sans supprimer les volumes (pour préserver la base de données)
    docker system prune -f --volumes=false
    echo "Nettoyage terminé (volume de données préservé)"
}

show_logs() {
    echo "Logs de l'application..."
    
    if [ "$(docker ps -q -f name=${CONTAINER_NAME})" ]; then
        docker logs -f --tail=50 ${CONTAINER_NAME}
    else
        echo "Aucune application en cours d'exécution"
        echo "   Lancez d'abord : ./docker.sh deploy"
    fi
}

show_status() {
    echo "Statut de l'application StrasFlow"
    echo "================================="

    if [ "$(docker ps -q -f name=${CONTAINER_NAME})" ]; then
        echo "Application: EN COURS"
        echo "URL: http://localhost:${PORT}"
        echo "Réseau: http://$(hostname -I | awk '{print $1}'):${PORT}"
        echo ""
        echo "Détails du conteneur:"
        docker ps -f name=${CONTAINER_NAME} --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
    else
        echo "Application: ARRÊTÉE"
    fi

    echo ""
    if [ "$(docker images -q ${IMAGE_NAME}:${TAG})" ]; then
        echo "Image disponible:"
        docker images ${IMAGE_NAME}:${TAG} --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}\t{{.CreatedAt}}"
    else
        echo "Image non construite"
        echo "   Construisez d'abord : ./docker.sh build"
    fi

    echo ""
    if docker volume ls | grep -q stras-flow_stras-flow-db; then
        echo "Volume de base de données: stras-flow_stras-flow-db (persistant)"
    else
        echo "Volume de base de données: non créé"
    fi
}

check_prerequisites() {
    if ! command -v docker >/dev/null 2>&1; then
        echo "Docker non installé"
        echo "   Installez d'abord: ./docker.sh install"
        exit 1
    fi
    
    if ! docker ps >/dev/null 2>&1; then
        echo "Docker non accessible (permissions ou service arrêté)"
        echo "   Vérifiez: sudo systemctl status docker"
        echo "   Permissions: sudo usermod -aG docker $USER"
        exit 1
    fi
}

main() {
    case "${1:-help}" in
        install)
            check_scripts
            install_deps
            ;;
        build)
            check_prerequisites
            check_scripts
            build_image
            ;;
        test)
            check_prerequisites
            check_scripts
            test_app
            ;;
        deploy)
            check_prerequisites
            check_scripts
            deploy_app
            ;;
        stop)
            check_prerequisites
            stop_app
            ;;
        clean)
            check_prerequisites
            clean_docker
            ;;
        logs)
            check_prerequisites
            show_logs
            ;;
        status)
            check_prerequisites
            show_status
            ;;
        help|--help|-h)
            show_help
            ;;
        *)
            echo "Commande inconnue : $1"
            echo ""
            show_help
            exit 1
            ;;
    esac
}

main "$@"