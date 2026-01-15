#!/bin/bash
set -e

# Couleurs
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}  Build Package Windows - Stras' Flow            ${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

VERSION="2.0.0"
BUILD_DIR="artifacts/windows/StrasFlow"

# Créer le répertoire de build
rm -rf artifacts/windows
mkdir -p "$BUILD_DIR/api"
mkdir -p "$BUILD_DIR/web"

echo -e "${BLUE}🔨 Étape 1/3: Installation des dépendances...${NC}"

# Installer les dépendances en parallèle
(cd api && npm ci --prefer-offline --no-audit) &
API_INSTALL_PID=$!

(cd web && npm ci --prefer-offline --no-audit) &
WEB_INSTALL_PID=$!

# Attendre la fin des installations
wait $API_INSTALL_PID
wait $WEB_INSTALL_PID

# Générer le Prisma Client avec tous les binaryTargets
echo -e "${BLUE}🔧 Génération du Prisma Client avec binaryTargets...${NC}"
cd api
npx prisma generate
cd ..

echo -e "${BLUE}🔨 Build API et Web en parallèle...${NC}"

# Build API en arrière-plan
(cd api && npm run build) &
API_BUILD_PID=$!

# Build Web en parallèle
(cd web && npm run build) &
WEB_BUILD_PID=$!

# Attendre la fin des deux builds
wait $API_BUILD_PID
wait $WEB_BUILD_PID

echo -e "${GREEN}✅ Builds terminés${NC}"

echo -e "${BLUE}📦 Étape 2/3: Optimisation et préparation...${NC}"

# Créer une base de données par défaut pré-initialisée
echo -e "${BLUE}  Création de la base de données par défaut...${NC}"
cd api

# Créer un fichier .env temporaire pour forcer le chemin de la DB
cat > .env.build << ENVEOF
DATABASE_URL=file:./data/stras-flow.db
JWT_SECRET=build-secret
API_PORT=4000
ENVEOF

mkdir -p data

# Exécuter migrations et seed avec le .env temporaire
DATABASE_URL="file:./data/stras-flow.db" npx prisma migrate deploy --schema=./prisma/schema.prisma
DATABASE_URL="file:./data/stras-flow.db" npx prisma db seed

# Restaurer le .env original (supprimer le temporaire)
rm -f .env.build

# Vérifier que la DB existe et la copier comme template
if [ -f "prisma/data/stras-flow.db" ]; then
    cp prisma/data/stras-flow.db stras-flow.db.default
    echo -e "${GREEN}  ✅ Base de données par défaut créée ($(du -h prisma/data/stras-flow.db | cut -f1))${NC}"
elif [ -f "data/stras-flow.db" ]; then
    cp data/stras-flow.db stras-flow.db.default
    echo -e "${GREEN}  ✅ Base de données par défaut créée ($(du -h data/stras-flow.db | cut -f1))${NC}"
else
    echo -e "${RED}  ❌ ERREUR: Base de données non trouvée${NC}"
    exit 1
fi
cd ..

# Optimiser les node_modules de l'API
echo -e "${BLUE}  Optimisation des dépendances API...${NC}"
cd api
rm -rf node_modules
npm ci --omit=dev --prefer-offline --no-audit
# Régénérer Prisma Client avec les binaryTargets (nécessaire après réinstallation)
npx prisma generate
find node_modules -type d -name '.cache' -o -name 'test' -o -name 'tests' -o -name '.github' -o -name '.git' | xargs rm -rf 2>/dev/null || true
find node_modules -type f \( -name '*.md' -o -name 'LICENSE*' -o -name '*.txt' -o -name 'CHANGELOG*' \) -delete 2>/dev/null || true
cd ..

# Optimiser les node_modules du web
echo -e "${BLUE}  Optimisation des dépendances Web...${NC}"
cd web
rm -rf node_modules
npm ci --omit=dev --prefer-offline --no-audit
find node_modules -type d -name '.cache' -o -name 'test' -o -name 'tests' -o -name '.github' -o -name '.git' | xargs rm -rf 2>/dev/null || true
find node_modules -type f \( -name '*.md' -o -name 'LICENSE*' -o -name '*.txt' -o -name 'CHANGELOG*' \) -delete 2>/dev/null || true
cd ..

echo -e "${YELLOW}📦 Étape 3/3: Création du package Windows...${NC}"

# Copier l'API buildée (node_modules optimisés)
echo -e "${BLUE}  Copie de l'API...${NC}"
cp -r api/dist "$BUILD_DIR/api/"
cp -r api/node_modules "$BUILD_DIR/api/"
cp api/package.json "$BUILD_DIR/api/"
cp -r api/prisma "$BUILD_DIR/api/"
cp -r api/public "$BUILD_DIR/api/"
cp api/stras-flow.db.default "$BUILD_DIR/api/"

# Créer un fichier .env de production
cat > "$BUILD_DIR/api/.env" << 'ENVEOF'
NODE_ENV=production
DATABASE_URL=file:./data/stras-flow.db
JWT_SECRET=change-this-secret-in-production
API_PORT=4000
ENVEOF

# Copier le WEB buildé
echo -e "${BLUE}  Copie du Web...${NC}"
mkdir -p "$BUILD_DIR/web/build/client"
mkdir -p "$BUILD_DIR/web/build/server"
cp -r web/build/client/* "$BUILD_DIR/web/build/client/"
cp -r web/build/server/* "$BUILD_DIR/web/build/server/"
cp web/server.js "$BUILD_DIR/web/"
cp web/package.json "$BUILD_DIR/web/"
cp -r web/node_modules "$BUILD_DIR/web/"

# Supprimer les tuiles du build car elles seront dans tiles.tar.gz
if [ -d "$BUILD_DIR/web/build/client/tiles" ]; then
    chmod -R u+w "$BUILD_DIR/web/build/client/tiles" 2>/dev/null || true
    rm -rf "$BUILD_DIR/web/build/client/tiles" 2>/dev/null || true
fi

# Compresser les tuiles et carte OSM
if [ -f "web/public/map.osm" ]; then
    cp web/public/map.osm "$BUILD_DIR/web/"
fi
if [ -d "web/public/tiles" ]; then
    echo -e "${BLUE}  Compression des tuiles...${NC}"
    # Créer un ZIP pour Windows (compatible PowerShell natif)
    if command -v zip &> /dev/null; then
        cd web/public
        zip -q -r "../../$BUILD_DIR/web/tiles.zip" tiles/
        cd ../..
        TILES_SIZE=$(du -sh web/public/tiles | cut -f1)
        COMPRESSED_SIZE=$(du -sh "$BUILD_DIR/web/tiles.zip" | cut -f1)
        echo -e "${GREEN}  Tuiles compressées: $TILES_SIZE → $COMPRESSED_SIZE${NC}"
    else
        echo -e "${YELLOW}  zip non disponible, tuiles non compressées${NC}"
    fi
fi

# Créer le script de démarrage Windows
cat > "$BUILD_DIR/start.bat" << 'EOF'
@echo off
chcp 65001 > nul
title Stras Flow

cd /d "%~dp0"

echo.
echo ========================================
echo      Stras Flow - Demarrage
echo ========================================
echo.

REM Nettoyer les ports avant de demarrer
echo Nettoyage des ports...
for /f "tokens=5" %%a in ('netstat -aon ^| find ":4000" ^| find "LISTENING"') do taskkill /F /PID %%a 2>nul
for /f "tokens=5" %%a in ('netstat -aon ^| find ":3000" ^| find "LISTENING"') do taskkill /F /PID %%a 2>nul
timeout /t 2 /nobreak > nul

REM Verifier Node.js
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERREUR] Node.js n'est pas installe
    echo    Telechargez-le sur https://nodejs.org
    pause
    exit /b 1
)

REM Creer le dossier data s'il n'existe pas
if not exist "api\data" mkdir api\data

REM Copier la DB par defaut si elle n'existe pas
if not exist "api\data\stras-flow.db" (
    if exist "api\stras-flow.db.default" (
        echo Installation de la base de donnees...
        copy /Y api\stras-flow.db.default api\data\stras-flow.db > nul
    )
)

REM Decompresser les tuiles au premier lancement
if exist "web\tiles.zip" (
    if not exist "web\tiles" (
        echo Extraction des tuiles cartographiques...
        powershell -NoProfile -Command "Expand-Archive -Path 'web\tiles.zip' -DestinationPath 'web\' -Force"
        if %ERRORLEVEL% EQU 0 (
            del web\tiles.zip
            echo Tuiles extraites avec succes
        ) else (
            echo [AVERTISSEMENT] Extraction echouee, tuiles non extraites
        )
    )
)

echo Demarrage de l'API...
cd api
set NODE_ENV=production
set API_HOST=0.0.0.0
set PORT=4000
set DATABASE_URL=file:./data/stras-flow.db
start "StrasFlow API" cmd /c "node dist\src\server.js"
cd ..

timeout /t 3 /nobreak > nul

echo Demarrage du serveur web...
cd web
set PORT=3000
set API_URL=http://127.0.0.1:4000/api
start "StrasFlow Web" cmd /c "npx react-router-serve .\build\server\index.js"
cd ..

timeout /t 3 /nobreak > nul

echo.
echo [OK] Stras Flow est demarre !
echo Application: http://localhost:3000
echo API: http://localhost:4000
echo.
echo Fermez cette fenetre pour arreter l'application
echo.

REM Ouvrir dans le navigateur
start http://localhost:3000

pause
EOF

timeout /t 3 /nobreak > nul

echo 🌐 Démarrage du serveur web...
cd web
set PORT=3000
set API_URL=http://127.0.0.1:4000/api
start "StrasFlow Web" cmd /c "npx react-router-serve .\build\server\index.js"
cd ..

timeout /t 3 /nobreak > nul

echo.
echo ✅ Stras' Flow est démarré !
echo 📱 Application: http://localhost:3000
echo 🔧 API: http://localhost:4000
echo.
echo 💡 Fermez cette fenêtre pour arrêter l'application
echo.

REM Ouvrir dans le navigateur
start http://localhost:3000

REM Attendre la fermeture
pause

REM Cleanup: Tuer les processus Node sur les ports 3000 et 4000
echo Arret de Stras Flow...
taskkill /F /IM node.exe /FI "WINDOWTITLE eq StrasFlow*" 2>nul
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :4000') do taskkill /F /PID %%a 2>nul
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000') do taskkill /F /PID %%a 2>nul
echo Ports liberes
EOF

# Créer un README
cat > "$BUILD_DIR/README.txt" << 'EOF'
StrasFlow v2.0.0 - Package Portable Windows

═══════════════════════════════════════════════════════════════

📋 PRÉREQUIS
- Node.js version 18 ou supérieure (https://nodejs.org)

📦 INSTALLATION
1. Décompressez cette archive où vous voulez
2. Double-cliquez sur start.bat

🚀 UTILISATION
L'application s'ouvrira automatiquement dans votre navigateur:
- Interface Web: http://localhost:3000
- API: http://localhost:4000

Pour arrêter l'application, fermez la fenêtre de commande.

📂 FICHIERS
- start.bat : Lance l'application
- api/ : Backend de l'application
- web/ : Frontend de l'application
- api/data/ : Base de données SQLite (créée au premier lancement)

═══════════════════════════════════════════════════════════════
EOF

# Créer une archive ZIP
echo -e "${BLUE}  Création de l'archive ZIP...${NC}"
cd artifacts/windows
if command -v zip &> /dev/null; then
    zip -q -r "StrasFlow-${VERSION}-Windows.zip" StrasFlow/
    echo -e "${GREEN}✓ Archive créée: StrasFlow-${VERSION}-Windows.zip${NC}"
elif command -v 7z &> /dev/null; then
    7z a -tzip -bso0 -bsp0 "StrasFlow-${VERSION}-Windows.zip" StrasFlow/
    echo -e "${GREEN}✓ Archive créée: StrasFlow-${VERSION}-Windows.zip${NC}"
else
    echo -e "${YELLOW}⚠ zip/7z non disponible, package créé dans: artifacts/windows/StrasFlow${NC}"
fi
cd ../..

echo -e "${BLUE}  Taille du package:${NC}"
du -sh artifacts/windows/

echo -e "${GREEN}✅ Build Windows terminé${NC}"
