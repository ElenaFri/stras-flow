#!/usr/bin/env bash
set -euo pipefail

# Script pour préparer l'environnement Electron (sans builder)
# Utilisé par le CI pour construire ensuite avec electron-builder

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
DESKTOP_DIR="$REPO_ROOT/desktop"

echo "📁 Creating Electron app structure..."
mkdir -p "$DESKTOP_DIR/src/main" "$DESKTOP_DIR/src/renderer" "$DESKTOP_DIR/build"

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

echo "⚙️ Creating electron-builder configuration..."
cat > "$DESKTOP_DIR/electron-builder.yml" << 'EOF'
appId: com.strasflow.app
productName: StrasFlow
directories:
  output: dist
files:
  - src/**/*
  - package.json
  - "!**/*.{ts,tsx,map}"
  - "!**/*.spec.js"
  - "!**/*.test.js"
  - "!**/node_modules/.cache/**"
compression: maximum
asar: true
asarUnpack:
  - "**/*.node"
win:
  target: nsis
  compression: maximum
linux:
  target:
    - AppImage
    - tar.gz
  compression: maximum
EOF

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

echo "✅ Electron structure prepared"
