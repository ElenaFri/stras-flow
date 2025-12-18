#!/usr/bin/env bash
set -euo pipefail

# Dossiers
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
WEB_DIR="$REPO_ROOT/web"
DESKTOP_DIR="$REPO_ROOT/desktop"

echo "📂 Repo root: $REPO_ROOT"
echo "📂 Web dir:   $WEB_DIR"
echo "📂 Desktop:   $DESKTOP_DIR"
echo ""

# 0) Vérifier les prérequis
echo "🔍 Checking prerequisites..."
command -v node >/dev/null 2>&1 || { echo "❌ Node.js not found"; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "❌ npm not found"; exit 1; }
echo "✅ node $(node --version)"
echo "✅ npm $(npm --version)"
echo ""

# 1) Build Web
echo "🏗️ Building web application..."
cd "$WEB_DIR"
echo "📦 Installing web dependencies..."
if [ -f "package-lock.json" ] || [ -f "npm-shrinkwrap.json" ]; then
  npm ci --legacy-peer-deps
else
  echo "ℹ️ No lockfile found; using npm install"
  npm install --legacy-peer-deps
fi
echo "✅ Web dependencies installed"
echo ""

echo "🔨 Running web build..."
npm run build || { echo "❌ Web build failed"; exit 1; }
echo "✅ Web build completed"
echo ""

# 2) Prépare l'app Electron
echo "📁 Creating Electron app structure..."
mkdir -p "$DESKTOP_DIR/src/main" "$DESKTOP_DIR/src/renderer" "$DESKTOP_DIR/build"
echo "✅ Electron directories created"
echo ""

# 3) package.json Electron
echo "📝 Creating Electron package.json..."
cat > "$DESKTOP_DIR/package.json" << 'EOF'
{
  "name": "strasflow-desktop",
  "version": "1.0.0",
  "private": true,
  "main": "src/main/main.js",
  "scripts": {
    "start": "electron .",
    "dist": "electron-builder"
  },
  "dependencies": {
    "express": "^4.21.2"
  },
  "devDependencies": {
    "electron": "^30.0.0",
    "electron-builder": "^24.0.0"
  }
}
EOF
echo "✅ package.json created"
echo ""

# 4) electron-builder.yml
echo "⚙️ Creating electron-builder configuration..."
cat > "$DESKTOP_DIR/electron-builder.yml" << 'EOF'
appId: com.strasflow.app
productName: StrasFlow
directories:
  output: dist
files:
  - src/**/*
  - package.json
win:
  target: nsis
linux:
  target:
    - AppImage
    - tar.gz
EOF
echo "✅ electron-builder.yml created"
echo ""

# 5) main.js
echo "📄 Creating Electron main process..."
cat > "$DESKTOP_DIR/src/main/main.js" << 'EOF'
const { app, BrowserWindow } = require('electron');
const path = require('path');
const express = require('express');

let server;

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  win.loadURL('http://127.0.0.1:3456');
}

app.whenReady().then(() => {
  const serverApp = express();
  const buildPath = path.join(__dirname, '../renderer');

  serverApp.use(express.static(buildPath));
  serverApp.get('*', (_req, res) => {
    res.sendFile(path.join(buildPath, 'index.html'));
  });

  server = serverApp.listen(3456, () => createWindow());
});

app.on('window-all-closed', () => {
  if (server) server.close();
  app.quit();
});
EOF
echo "✅ main.js created"
echo ""

# 6) Copie du build client dans renderer
echo "📦 Copying web build to renderer..."
CLIENT_BUILD="$WEB_DIR/build/client"
if [ ! -d "$CLIENT_BUILD" ]; then
  echo "❌ Client build not found at: $CLIENT_BUILD"
  exit 1
fi
rm -rf "$DESKTOP_DIR/src/renderer/"*
cp -r "$CLIENT_BUILD/"* "$DESKTOP_DIR/src/renderer/"
echo "✅ Web build copied to renderer"
echo ""

# 7) Installe deps Electron et package
echo "📦 Installing Electron dependencies..."
cd "$DESKTOP_DIR"
if [ -f "package-lock.json" ] || [ -f "npm-shrinkwrap.json" ]; then
  npm ci --legacy-peer-deps || { echo "❌ Failed to install Electron deps"; exit 1; }
else
  echo "ℹ️ No lockfile for desktop; using npm install"
  npm install --legacy-peer-deps || { echo "❌ Failed to install Electron deps"; exit 1; }
fi
echo "✅ Electron dependencies installed"
echo ""

echo "📦 Building Electron installer..."
npm run dist || { echo "❌ Electron build failed"; exit 1; }
echo "✅ Electron build completed"
echo ""

echo "🧹 Cleaning up intermediate build artifacts..."
cd "$DESKTOP_DIR/dist"
find . -type f \( -name "*.blockmap" -o -name "*.yml" -o -name "*.yaml" -o -name "SHA256SUMS*" \) -delete 2>/dev/null || true
echo "✅ Cleanup completed"
echo ""

echo "✅ Build completed successfully!"
echo "📦 Installer generated at: $DESKTOP_DIR/dist"
echo "📊 Final artifact size:"
du -sh "$DESKTOP_DIR/dist"