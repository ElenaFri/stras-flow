#!/bin/bash

# Script de déploiement pour StrasFlow
# Usage: ./docker.sh [install|build|test|deploy|stop|clean|logs]

set -e

# Détecter l'IP locale de l'hôte
HOST_IP=$(ip addr show | grep 'inet ' | grep -v '127.0.0.1' | awk '{print $2}' | cut -d'/' -f1 | head -1)
export HOST_IP
echo "IP locale détectée: $HOST_IP"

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
    echo "Commandes disponibles :"
    echo "  install    - Installer les dépendances (Docker, Docker Compose)"
    echo "  build      - Construire l'image Docker"
    echo "  test       - Construire et tester l'application"
    echo "  deploy     - Déployer l'application en production"
    echo "  stop       - Arrêter l'application"
    echo "  clean      - Nettoyer les images et conteneurs (préserve les données)"
    echo "  prune      - Nettoyage agressif (images, conteneurs, build cache)"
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

prune_docker() {
    echo "Nettoyage agressif Docker..."
    echo ""
    echo "Espace utilisé avant nettoyage:"
    docker system df
    echo ""
    
    read -p "Voulez-vous continuer ? Cela supprimera toutes les images non utilisées (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "Annulé"
        return
    fi
    
    # Supprimer tous les conteneurs arrêtés
    echo "Suppression des conteneurs arrêtés..."
    docker container prune -f
    
    # Supprimer toutes les images non utilisées (en protégeant GitLab Runner et stras-flow)
    echo "Suppression des images non utilisées (sauf GitLab Runner)..."
    unused_images=$(docker images --filter "dangling=false" --format "{{.Repository}}:{{.Tag}}" | grep -v "^<none>")
    for image in $unused_images; do
        # Protéger les images GitLab Runner et stras-flow
        if [[ "$image" =~ gitlab.*runner ]] || [[ "$image" =~ stras-flow ]]; then
            echo "  Préservé: $image (protégé)"
        else
            # Vérifier si l'image est utilisée par un conteneur
            if ! docker ps -a --format "{{.Image}}" | grep -q "^${image}$"; then
                echo "  Suppression: $image"
                docker rmi "$image" 2>/dev/null || true
            fi
        fi
    done
    
    # Nettoyer les images dangling
    docker image prune -f
    
    # Nettoyer le build cache
    echo "Nettoyage du build cache..."
    docker builder prune -a -f
    
    # Nettoyer les volumes non utilisés (en protégeant les volumes stras-flow et runner)
    echo "Nettoyage des volumes non utilisés (sauf stras-flow et runner)..."
    # Lister tous les volumes non utilisés
    unused_volumes=$(docker volume ls -qf dangling=true)
    if [ -n "$unused_volumes" ]; then
        # Filtrer pour exclure les volumes stras-flow et runner
        for vol in $unused_volumes; do
            if [[ "$vol" =~ stras-flow ]] || [[ "$vol" =~ runner ]]; then
                echo "  Préservé: $vol (protégé)"
            else
                echo "  Suppression: $vol"
                docker volume rm "$vol" 2>/dev/null || true
            fi
        done
    else
        echo "  Aucun volume dangling trouvé"
    fi
    
    # Nettoyer les réseaux non utilisés
    echo "Nettoyage des réseaux non utilisés..."
    docker network prune -f
    
    echo ""
    echo "Espace utilisé après nettoyage:"
    docker system df
    echo ""
    echo "Nettoyage agressif terminé !"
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
        echo "Application : EN COURS"
        echo "URL : http://localhost:${PORT}"
        echo "Réseau : http://$(hostname -I | awk '{print $1}'):${PORT}"
        echo ""
        echo "Détails du conteneur :"
        docker ps -f name=${CONTAINER_NAME} --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
    else
        echo "Application- : ARRÊTÉE"
    fi

    echo ""
    if [ "$(docker images -q ${IMAGE_NAME}:${TAG})" ]; then
        echo "Image disponible :"
        docker images ${IMAGE_NAME}:${TAG} --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}\t{{.CreatedAt}}"
    else
        echo "Image non construite"
        echo "   Construisez d'abord : ./docker.sh build"
    fi

    echo ""
    if docker volume ls | grep -q stras-flow_stras-flow-db; then
        echo "Volume de base de données : stras-flow_stras-flow-db (persistant)"
    else
        echo "Volume de base de données : non créé"
    fi
}

check_prerequisites() {
    if ! command -v docker >/dev/null 2>&1; then
        echo "Docker non installé"
        echo "   Installez d'abord : ./docker.sh install"
        exit 1
    fi
    
    if ! docker ps >/dev/null 2>&1; then
        echo "Docker non accessible (permissions ou service arrêté)"
        echo "   Vérifiez : sudo systemctl status docker"
        echo "   Permissions : sudo usermod -aG docker $USER"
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
        prune)
            check_prerequisites
            prune_docker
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