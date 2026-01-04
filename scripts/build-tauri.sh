#!/bin/bash

# Script pour construire l'application Tauri localement
# Usage: ./scripts/build-tauri.sh
# 🛡️ VERSION ANTI-OOM avec protection contre les SIGKILL

set -e

echo "🏗️  Construction de Stras' Flow avec Tauri (mode économie RAM)..."

# Couleurs pour l'affichage
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Vérifier que nous sommes à la racine du projet
if [ ! -f "src-tauri/Cargo.toml" ]; then
    echo -e "${RED}❌ Erreur: Ce script doit être exécuté depuis la racine du projet${NC}"
    exit 1
fi

# ==== DÉTECTION ET GESTION AUTOMATIQUE DE LA RAM ====
echo -e "${YELLOW}🔍 Analyse de la RAM disponible...${NC}"
AVAILABLE_RAM_KB=$(grep MemAvailable /proc/meminfo | awk '{print $2}')
AVAILABLE_RAM_GB=$((AVAILABLE_RAM_KB / 1024 / 1024))

echo -e "${BLUE}📊 RAM disponible: ${AVAILABLE_RAM_GB}GB${NC}"

if [ $AVAILABLE_RAM_GB -lt 6 ]; then
    echo -e "${RED}⚠️  ATTENTION: Moins de 6GB de RAM disponible!${NC}"
    echo -e "${YELLOW}🛡️  Activation du mode ultra-économie de RAM...${NC}"
    
    # Variables d'environnement pour réduire drastiquement l'usage mémoire
    export CARGO_BUILD_JOBS=1
    export CARGO_INCREMENTAL=0
    export MAKEFLAGS="-j1"
    
    # Créer un swap temporaire si pas assez de RAM
    if [ $AVAILABLE_RAM_GB -lt 4 ]; then
        echo -e "${YELLOW}📦 Création d'un swap de 4GB pour éviter les OOM...${NC}"
        sudo dd if=/dev/zero of=/tmp/swapfile bs=1M count=4096 2>/dev/null || true
        sudo chmod 600 /tmp/swapfile 2>/dev/null || true
        sudo mkswap /tmp/swapfile 2>/dev/null || true
        sudo swapon /tmp/swapfile 2>/dev/null || true
        echo -e "${GREEN}✅ Swap activé${NC}"
        SWAP_CREATED=1
    fi
else
    echo -e "${GREEN}✅ RAM suffisante (${AVAILABLE_RAM_GB}GB)${NC}"
    export CARGO_BUILD_JOBS=2
    export CARGO_INCREMENTAL=0
fi

# 1. Construction du frontend
echo -e "${BLUE}📦 Étape 1/3: Installation des dépendances frontend...${NC}"
cd web
npm ci

echo -e "${BLUE}🔨 Étape 2/3: Construction du frontend React Router...${NC}"
npm run build

# 2. Copie du build dans dist/
echo -e "${BLUE}📂 Copie du frontend dans dist/...${NC}"
cd ..
mkdir -p dist
cp -r web/build/client/* dist/

# 3. Construction de l'application Tauri
echo -e "${BLUE}🦀 Étape 3/3: Construction de l'application Tauri...${NC}"
cd src-tauri

# Monitoring de la RAM en arrière-plan
(
    while true; do
        MEM_USED=$(free -m | awk 'NR==2{printf "%.1f%%", $3*100/$2}')
        echo -e "${BLUE}[$(date +%H:%M:%S)] RAM utilisée: $MEM_USED${NC}"
        sleep 30
    done
) &
MONITOR_PID=$!

# Build avec gestion d'erreur
echo -e "${YELLOW}⚙️  Configuration: CARGO_BUILD_JOBS=${CARGO_BUILD_JOBS}, CARGO_INCREMENTAL=${CARGO_INCREMENTAL}${NC}"
if ! cargo tauri build; then
    kill $MONITOR_PID 2>/dev/null || true
    echo -e "${RED}❌ Build échoué!${NC}"
    
    # Nettoyage du swap si créé
    if [ -n "$SWAP_CREATED" ]; then
        echo -e "${YELLOW}🧹 Nettoyage du swap...${NC}"
        sudo swapoff /tmp/swapfile 2>/dev/null || true
        sudo rm -f /tmp/swapfile 2>/dev/null || true
    fi
    exit 1
fi

# Arrêter le monitoring
kill $MONITOR_PID 2>/dev/null || true

# Nettoyage du swap si créé
if [ -n "$SWAP_CREATED" ]; then
    echo -e "${YELLOW}🧹 Nettoyage du swap...${NC}"
    sudo swapoff /tmp/swapfile 2>/dev/null || true
    sudo rm -f /tmp/swapfile 2>/dev/null || true
fi

echo -e "${GREEN}✅ Construction terminée avec succès!${NC}"
echo ""
echo "📦 Les artefacts sont disponibles dans:"
echo "   - Windows: src-tauri/target/release/bundle/msi/ et src-tauri/target/release/bundle/nsis/"
echo "   - Linux: src-tauri/target/release/bundle/deb/ et src-tauri/target/release/bundle/appimage/"
echo "   - macOS: src-tauri/target/release/bundle/dmg/ et src-tauri/target/release/bundle/macos/"
