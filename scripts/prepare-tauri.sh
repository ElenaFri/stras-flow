#!/usr/bin/env bash
set -euo pipefail

# Script pour préparer et builder l'app Tauri
# Génère un .exe Windows de ~10-20 MB au lieu de 500+ MB avec Electron
# 🛡️ VERSION ANTI-OOM avec protection contre les SIGKILL

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
WEB_BUILD="$REPO_ROOT/web/build/client"

echo "🦀 Building Tauri desktop application (mode économie RAM)..."

# Vérifier que Rust est installé
if ! command -v cargo &> /dev/null; then
    echo "❌ Rust n'est pas installé. Installez-le depuis https://rustup.rs/"
    exit 1
fi

# ==== DÉTECTION ET GESTION AUTOMATIQUE DE LA RAM ====
echo "🔍 Analyse de la RAM disponible..."
AVAILABLE_RAM_KB=$(grep MemAvailable /proc/meminfo | awk '{print $2}')
AVAILABLE_RAM_GB=$((AVAILABLE_RAM_KB / 1024 / 1024))

echo "📊 RAM disponible: ${AVAILABLE_RAM_GB}GB"

if [ $AVAILABLE_RAM_GB -lt 6 ]; then
    echo "⚠️  Moins de 6GB de RAM - activation du mode ultra-économie..."
    export CARGO_BUILD_JOBS=1
    export CARGO_INCREMENTAL=0
    export MAKEFLAGS="-j1"
    
    # Créer un swap temporaire si critique
    if [ $AVAILABLE_RAM_GB -lt 4 ]; then
        echo "📦 Création d'un swap de 4GB..."
        sudo dd if=/dev/zero of=/tmp/swapfile bs=1M count=4096 2>/dev/null || true
        sudo chmod 600 /tmp/swapfile 2>/dev/null || true
        sudo mkswap /tmp/swapfile 2>/dev/null || true
        sudo swapon /tmp/swapfile 2>/dev/null || true
        SWAP_CREATED=1
    fi
else
    echo "✅ RAM suffisante (${AVAILABLE_RAM_GB}GB)"
    export CARGO_BUILD_JOBS=2
    export CARGO_INCREMENTAL=0
fi

# Vérifier que le build web existe
if [ ! -d "$WEB_BUILD" ]; then
    echo "❌ Le build web n'existe pas. Lancez 'cd web && npm run build' d'abord."
    exit 1
fi

echo "📦 Copying web build to Tauri..."
mkdir -p "$REPO_ROOT/dist"
cp -r "$WEB_BUILD"/* "$REPO_ROOT/dist/"

echo "🔨 Building Tauri app (cela peut prendre quelques minutes la première fois)..."
echo "⚙️  Configuration: CARGO_BUILD_JOBS=${CARGO_BUILD_JOBS}, CARGO_INCREMENTAL=${CARGO_INCREMENTAL}"
cd "$REPO_ROOT/src-tauri"

# Build en mode release avec optimisations maximales
# Monitoring de RAM en arrière-plan
(
    while true; do
        MEM_USED=$(free -m | awk 'NR==2{printf "%.1f%%", $3*100/$2}')
        echo "[$(date +%H:%M:%S)] RAM utilisée: $MEM_USED"
        sleep 30
    done
) &
MONITOR_PID=$!

if ! cargo tauri build --bundles nsis; then
    kill $MONITOR_PID 2>/dev/null || true
    echo "❌ Build échoué!"
    
    # Nettoyage du swap si créé
    if [ -n "${SWAP_CREATED:-}" ]; then
        sudo swapoff /tmp/swapfile 2>/dev/null || true
        sudo rm -f /tmp/swapfile 2>/dev/null || true
    fi
    exit 1
fi

kill $MONITOR_PID 2>/dev/null || true

# Nettoyage du swap si créé
if [ -n "${SWAP_CREATED:-}" ]; then
    echo "🧹 Nettoyage du swap..."
    sudo swapoff /tmp/swapfile 2>/dev/null || true
    sudo rm -f /tmp/swapfile 2>/dev/null || true
fi

echo "✅ Build terminé!"
echo "📁 L'installateur se trouve dans: $REPO_ROOT/src-tauri/target/release/bundle/nsis/"
echo ""
echo "Taille approximative attendue: 10-20 MB"
