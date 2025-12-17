#!/bin/bash
set -euo pipefail
set -x

# Répertoires de référence
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
WEB_DIR="$REPO_ROOT/web"
ELECTRON_DIR="$REPO_ROOT/desktop"

echo "Repo root: $REPO_ROOT"
echo "Web dir:   $WEB_DIR"
echo "Electron:  $ELECTRON_DIR"

# 1) Crée l'arborescence Electron dans desktop/
mkdir -p "$ELECTRON_DIR/src/main" "$ELECTRON_DIR/src/renderer" "$ELECTRON_DIR/build"

# 2) Génère le package.json Electron
cat > "$ELECTRON_DIR/package.json" << 'EOF'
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

# 3) Fichier de config electron-builder
cat > "$ELECTRON_DIR/electron-builder.yml" << 'EOF'
appId: com.strasflow.app
productName: StrasFlow
directories:
  output: dist
files:
  - src/**/*
  - package.json
win:
  target: nsis
  icon: build/icon.ico
EOF

# 4) main.js avec serveur Express (sert build client React Router)
cat > "$ELECTRON_DIR/src/main/main.js" << 'EOF'
const { app, BrowserWindow } = require('electron');
const path = require('path');
const express = require('express');

let server;

const createWindow = () => {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });
  win.loadURL('http://localhost:3456');
};

app.whenReady().then(() => {
  const serverApp = express();
  const buildPath = path.join(__dirname, '../renderer');

  serverApp.use(express.static(buildPath));
  serverApp.get('*', (req, res) => {
    res.sendFile(path.join(buildPath, 'index.html'));
  });

  server = serverApp.listen(3456, () => {
    createWindow();
  });
});

app.on('window-all-closed', () => {
  if (server) server.close();
  app.quit();
});
EOF

# 5) Build du front React Router
echo "Building web app..."
pushd "$WEB_DIR" >/dev/null
npm ci --legacy-peer-deps --ignore-scripts || npm install
npm run build
popd >/dev/null

# 6) Copie du build client vers renderer
echo "Copying client build to Electron renderer..."
mkdir -p "$ELECTRON_DIR/src/renderer"
cp -r "$WEB_DIR/build/client/"* "$ELECTRON_DIR/src/renderer/"

# 7) Installation deps + packaging Electron
echo "Installing Electron deps and packaging..."
pushd "$ELECTRON_DIR" >/dev/null
npm install
npm run dist
popd >/dev/null

echo "Build Electron terminé. Installeur dans: $ELECTRON_DIR/dist/"