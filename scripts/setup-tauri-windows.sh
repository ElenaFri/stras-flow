#!/bin/bash
set -e

# ==== SOLUTION ANTI-OOM: Créer swap pour éviter les SIGKILL ====
echo "🛡️ Configuration anti-OOM killer..."
free -h
echo "📊 Création d'un swap de 4GB pour sécuriser le build..."
dd if=/dev/zero of=/swapfile bs=1M count=4096 || true
chmod 600 /swapfile || true
mkswap /swapfile || true
swapon /swapfile || true
free -h
echo "✅ Swap activé"

# Installer Node.js
echo "📦 Installation de Node.js..."
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs
node --version
npm --version

# Installer Wine et MinGW pour cross-compilation Windows
echo "🍷 Installation de Wine et MinGW..."
dpkg --add-architecture i386
apt-get update
apt-get install -y wine wine32 wine64 mingw-w64 gcc-mingw-w64-x86-64 imagemagick nsis

# Installer dépendances Tauri Linux (nécessaires même pour cross-compilation)
echo "📚 Installation des dépendances Tauri..."
apt-get install -y libwebkit2gtk-4.1-dev build-essential wget libssl-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev

# Créer l'icône .ico pour Windows
echo "🎨 Création de l'icône Windows..."
mkdir -p src-tauri/icons
convert web/public/icon.png -define icon:auto-resize=256,128,64,48,32,16 src-tauri/icons/icon.ico || cp web/public/icon.png src-tauri/icons/icon.png

# Ajouter la target Rust Windows
echo "🦀 Configuration de Rust pour Windows..."
rustup target add x86_64-pc-windows-gnu

# Installer le CLI Tauri
echo "⚙️ Installation de Tauri CLI..."
cargo install tauri-cli --version "^2.0.0"

rustc --version
cargo --version

echo "✅ Configuration terminée"
