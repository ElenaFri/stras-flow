#!/bin/bash

set -e

echo "Installation automatique des dépendances pour StrasFlow"

command_exists() {
    command -v "$1" >/dev/null 2>&1
}

install_apt_package() {
    if ! dpkg -l | grep -q "^ii  $1 "; then
        echo "Installation de $1..."
        sudo apt-get update -qq
        sudo apt-get install -y "$1"
        echo "  $1 installé"
    else
        echo "  $1 déjà installé"
    fi
}

if ! sudo -n true 2>/dev/null; then
    echo "Ce script nécessite les privilèges sudo pour installer les dépendances."
    echo "Veuillez entrer votre mot de passe si demandé."
fi

echo ""
echo "1. Vérification et installation de curl..."
install_apt_package "curl"

echo ""
echo "2. Vérification et installation de Docker..."
if ! command_exists docker; then
    echo "Installation de Docker..."
    curl -fsSL https://get.docker.com -o get-docker.sh
    sudo sh get-docker.sh
    sudo usermod -aG docker $USER
    rm get-docker.sh
    echo "  Docker installé (redémarrage requis pour les privilèges utilisateur)"
else
    echo "  Docker déjà installé"
fi

echo ""
echo "3. Vérification et installation de Docker Compose..."
if ! command_exists docker-compose; then
    install_apt_package "docker-compose"
else
    echo "  Docker Compose déjà installé"
fi

echo ""
echo "4. Vérification du service Docker..."
if ! sudo systemctl is-active --quiet docker; then
    echo "Démarrage du service Docker..."
    sudo systemctl start docker
    sudo systemctl enable docker
    echo "  Service Docker démarré"
else
    echo "  Service Docker actif"
fi

echo ""
echo "5. Test des permissions Docker..."
if ! docker ps >/dev/null 2>&1; then
    echo "  Permissions Docker insuffisantes."
    echo "  Vous devrez peut-être redémarrer votre session ou exécuter:"
    echo "  sudo usermod -aG docker $USER && newgrp docker"
else
    echo "  Permissions Docker OK"
fi

echo ""
echo "6. Vérification des versions installées..."
echo "Docker : $(docker --version)"
echo "Docker Compose : $(docker-compose --version)"
echo "Curl : $(curl --version | head -1)"

echo ""
echo "Installation des dépendances terminée !"
echo ""
echo "IMPORTANT: Avant de construire l'image Docker, créez le fichier api/.env"
echo "           à partir de api/.env.example et configurez vos variables d'environnement."
echo ""
echo "Si c'était votre première installation de Docker,"
echo "vous devrez peut-être redémarrer votre session pour"
echo "que les permissions prennent effet."
echo ""