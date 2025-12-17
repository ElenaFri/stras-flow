#!/bin/bash

# Crée l'arborescence Electron
mkdir -p src/main src/renderer build

# package.json Electron
cat > package.json << 'EOF'
{
  "name": "StrasFlow",
  "version": "1.0.0",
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

# electron-builder.yml
cat > electron-builder.yml << 'EOF'
appId: com.strasflow.app
productName: Stras' Flow
directories:
  output: dist
files:
  - src/**/*
  - package.json
win:
  target: nsis
  icon: build/icon.ico
EOF

# main.js avec serveur Express
cat > src/main/main.js << 'EOF'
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

# Build le front React
cd ../web
npm run build

# Copie le build dans Electron
cd ..
cp -r web/build/client/* src/renderer/

# Installe et package
npm install
npm run dist
npx electron-builder --win --x64 --publish never

echo "Build Electron terminé. Fichier dans dist/"