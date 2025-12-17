#!/usr/bin/env bash
set -euo pipefail
set -x

# Dossiers
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
WEB_DIR="$REPO_ROOT/web"
DESKTOP_DIR="$REPO_ROOT/desktop"

echo "Repo root: $REPO_ROOT"
echo "Web dir:   $WEB_DIR"
echo "Desktop:   $DESKTOP_DIR"

# 0) Prérequis
command -v node >/dev/null 2>&1 || { echo "Node.js introuvable dans le runner"; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "npm introuvable dans le runner"; exit 1; }

# 1) Build Web (React Router -> build/{client,server})
cd "$WEB_DIR"
# Installe les deps si node_modules absent
if [ ! -d "node_modules" ]; then
  npm ci --legacy-peer-deps --ignore-scripts || npm install --legacy-peer-deps
fi
npm run build

# 2) Prépare l'app Electron
mkdir -p "$DESKTOP_DIR/src/main" "$DESKTOP_DIR/src/renderer" "$DESKTOP_DIR/build"

# 3) package.json Electron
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

# 4) electron-builder (sans icône pour éviter erreur si manquante)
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
EOF

# 5) main.js (sert le client RRv7 en statique + fallback index.html)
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

# 6) Copie du build client dans renderer
CLIENT_BUILD="$WEB_DIR/build/client"
test -d "$CLIENT_BUILD" || { echo "Dossier client introuvable: $CLIENT_BUILD"; exit 1; }

# Nettoie le renderer et copie
rm -rf "$DESKTOP_DIR/src/renderer/"*
cp -r "$CLIENT_BUILD/"* "$DESKTOP_DIR/src/renderer/"

# 7) Installe deps Electron et package
cd "$DESKTOP_DIR"
npm install
npm run dist

echo "OK - Installeur généré dans: $DESKTOP_DIR/dist"