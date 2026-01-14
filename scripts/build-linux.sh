#!/bin/bash

# Script pour construire les installeurs Linux (.deb et .AppImage)
# Build une seule fois l'API et le frontend, puis crée les deux formats

set -e

# Couleurs
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}  Build Installeurs Linux - Stras' Flow          ${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

VERSION="2.0.0"
ARCH="amd64"
PKG_NAME="strasflow"
APP_NAME="StrasFlow"

# ═══════════════════════════════════════════════════════
# ÉTAPE 1 : BUILD DE L'APPLICATION (une seule fois)
# ═══════════════════════════════════════════════════════

echo -e "${BLUE}🔨 Étape 1/5: Build API...${NC}"
cd api
npm ci
npm run build
cd ..

echo -e "${BLUE}📦 Étape 2/5: Package API...${NC}"
cd api
npm ci --production
# Nettoyer les fichiers inutiles pour réduire la taille
npm prune --production
rm -rf node_modules/**/.cache node_modules/**/test node_modules/**/tests
rm -rf node_modules/**/*.md node_modules/**/LICENSE* node_modules/**/*.txt
rm -rf node_modules/**/.github node_modules/**/.git
cd ..

echo -e "${BLUE}🔨 Étape 3/5: Build frontend...${NC}"
cd web
npm ci
npm run build
cd ..

# ═══════════════════════════════════════════════════════
# ÉTAPE 2 : CRÉATION DU PACKAGE .DEB
# ═══════════════════════════════════════════════════════

echo -e "${YELLOW}📦 Étape 4a/5: Création du package .deb...${NC}"

BUILD_DIR="/tmp/${PKG_NAME}_${VERSION}_${ARCH}"
rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR/DEBIAN"
mkdir -p "$BUILD_DIR/opt/strasflow/api"
mkdir -p "$BUILD_DIR/opt/strasflow/web"
mkdir -p "$BUILD_DIR/usr/share/applications"
mkdir -p "$BUILD_DIR/usr/bin"

# Copier l'API (node_modules optimisés)
echo -e "${BLUE}  Copie de l'API...${NC}"
cp -r api/dist "$BUILD_DIR/opt/strasflow/api/"
cp -r api/node_modules "$BUILD_DIR/opt/strasflow/api/"
cp api/package.json "$BUILD_DIR/opt/strasflow/api/"
cp -r api/prisma "$BUILD_DIR/opt/strasflow/api/"
cp -r api/public "$BUILD_DIR/opt/strasflow/api/"

# Copier le frontend
mkdir -p "$BUILD_DIR/opt/strasflow/web/build/client"
mkdir -p "$BUILD_DIR/opt/strasflow/web/build/server"
cp -r web/build/client/* "$BUILD_DIR/opt/strasflow/web/build/client/"
cp -r web/build/server/* "$BUILD_DIR/opt/strasflow/web/build/server/"

# Copier les node_modules du web (nécessaire pour react-router-serve)
echo -e "${BLUE}  Copie des node_modules web...${NC}"
cp -r web/node_modules "$BUILD_DIR/opt/strasflow/web/"

# Compresser les tuiles et carte OSM
if [ -f "web/public/map.osm" ]; then
    cp web/public/map.osm "$BUILD_DIR/opt/strasflow/web/"
fi
if [ -d "web/public/tiles" ]; then
    echo -e "${BLUE}  Compression des tuiles...${NC}"
    tar -czf "$BUILD_DIR/opt/strasflow/web/tiles.tar.gz" -C web/public tiles/
    TILES_SIZE=$(du -sh web/public/tiles | cut -f1)
    COMPRESSED_SIZE=$(du -sh "$BUILD_DIR/opt/strasflow/web/tiles.tar.gz" | cut -f1)
    echo -e "${GREEN}  Tuiles compressées: $TILES_SIZE → $COMPRESSED_SIZE${NC}"
fi

# Créer le script de lancement
cat > "$BUILD_DIR/opt/strasflow/start.sh" << 'EOF'
#!/bin/bash
cd "$(dirname "$0")"

# Décompresser les tuiles au premier lancement si nécessaire
if [ -f "web/tiles.tar.gz" ] && [ ! -d "web/tiles" ]; then
    echo "🗺️  Première exécution : extraction des tuiles cartographiques..."
    tar -xzf web/tiles.tar.gz -C web/
    # Supprimer l'archive pour économiser l'espace disque
    rm -f web/tiles.tar.gz
    echo "✅ Tuiles extraites"
fi

# Démarrer l'API en arrière-plan
cd api
export NODE_ENV=production
export API_HOST=0.0.0.0
export PORT=3001
node dist/server.js &
API_PID=$!

# Attendre que l'API démarre
sleep 2

# Démarrer le serveur web Node.js (React Router SSR)
cd ../web
export PORT=3456
export API_URL=http://localhost:3001/api
node node_modules/.bin/react-router-serve build/server/index.js &
WEB_PID=$!

# Attendre que le serveur web démarre
sleep 2

# Ouvrir dans le navigateur par défaut
xdg-open "http://localhost:3456" 2>/dev/null || sensible-browser "http://localhost:3456" 2>/dev/null

echo "Stras' Flow démarre..."
echo "Fermez cette fenêtre pour arrêter l'application"

# Cleanup à la fin
trap "kill $API_PID $WEB_PID 2>/dev/null" EXIT INT TERM

# Garder le processus vivant
wait
EOF

chmod +x "$BUILD_DIR/opt/strasflow/start.sh"

# Copier l'icône
if [ -f "web/build/client/icon.png" ]; then
    cp web/build/client/icon.png "$BUILD_DIR/opt/strasflow/"
fi

# Créer le lien symbolique dans /usr/bin
cat > "$BUILD_DIR/usr/bin/strasflow" << 'EOF'
#!/bin/bash
/opt/strasflow/start.sh
EOF
chmod +x "$BUILD_DIR/usr/bin/strasflow"

# Créer le fichier .desktop
cat > "$BUILD_DIR/usr/share/applications/strasflow.desktop" << EOF
[Desktop Entry]
Name=Stras' Flow
Comment=Application de gestion de flux
Exec=/opt/strasflow/start.sh
Icon=/opt/strasflow/icon.png
Terminal=true
Type=Application
Categories=Utility;Office;
EOF

# Créer le fichier de contrôle .deb
cat > "$BUILD_DIR/DEBIAN/control" << EOF
Package: strasflow
Version: ${VERSION}
Section: utils
Priority: optional
Architecture: ${ARCH}
Depends: nodejs (>= 18), python3
Maintainer: StrasFlow Team
Description: Stras' Flow Desktop Application
 Application de gestion de flux pour Strasbourg
EOF

# Construire le .deb
echo -e "${BLUE}  Taille du package:${NC}"
du -sh "$BUILD_DIR"
dpkg-deb --build "$BUILD_DIR"

# Déplacer le .deb
mkdir -p artifacts/linux
mv "${BUILD_DIR}.deb" "artifacts/linux/${PKG_NAME}_${VERSION}_${ARCH}.deb"
rm -rf "$BUILD_DIR"

echo -e "${GREEN}✅ Package .deb créé${NC}"

# ═══════════════════════════════════════════════════════
# ÉTAPE 3 : CRÉATION DE L'APPIMAGE
# ═══════════════════════════════════════════════════════

echo -e "${YELLOW}📦 Étape 4b/5: Création de l'AppImage...${NC}"

BUILD_DIR="/tmp/${APP_NAME}.AppDir"
rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR/usr/bin"
mkdir -p "$BUILD_DIR/usr/share/strasflow/api"
mkdir -p "$BUILD_DIR/usr/share/strasflow/web"

# Copier l'API (réutilise les node_modules déjà optimisés)
echo -e "${BLUE}  Copie de l'API...${NC}"
cp -r api/dist "$BUILD_DIR/usr/share/strasflow/api/"
cp -r api/node_modules "$BUILD_DIR/usr/share/strasflow/api/"
cp api/package.json "$BUILD_DIR/usr/share/strasflow/api/"
cp -r api/prisma "$BUILD_DIR/usr/share/strasflow/api/"
cp -r api/public "$BUILD_DIR/usr/share/strasflow/api/"

# Copier le frontend
mkdir -p "$BUILD_DIR/usr/share/strasflow/web/build/client"
mkdir -p "$BUILD_DIR/usr/share/strasflow/web/build/server"
cp -r web/build/client/* "$BUILD_DIR/usr/share/strasflow/web/build/client/"
cp -r web/build/server/* "$BUILD_DIR/usr/share/strasflow/web/build/server/"

# Copier les node_modules du web
echo -e "${BLUE}  Copie des node_modules web...${NC}"
cp -r web/node_modules "$BUILD_DIR/usr/share/strasflow/web/"

# Compresser les tuiles et carte OSM
if [ -f "web/public/map.osm" ]; then
    cp web/public/map.osm "$BUILD_DIR/usr/share/strasflow/web/"
fi
if [ -d "web/public/tiles" ]; then
    echo -e "${BLUE}  Compression des tuiles...${NC}"
    tar -czf "$BUILD_DIR/usr/share/strasflow/web/tiles.tar.gz" -C web/public tiles/
fi

# Créer le script AppRun
cat > "$BUILD_DIR/AppRun" << 'EOF'
#!/bin/bash
SELF=$(readlink -f "$0")
HERE=${SELF%/*}

# Décompresser les tuiles au premier lancement si nécessaire
if [ -f "$HERE/usr/share/strasflow/web/tiles.tar.gz" ] && [ ! -d "$HERE/usr/share/strasflow/web/tiles" ]; then
    echo "🗺️  Première exécution : extraction des tuiles cartographiques..."
    tar -xzf "$HERE/usr/share/strasflow/web/tiles.tar.gz" -C "$HERE/usr/share/strasflow/web/"
    # Supprimer l'archive pour économiser l'espace disque
    rm -f "$HERE/usr/share/strasflow/web/tiles.tar.gz"
    echo "✅ Tuiles extraites"
fi

cd "$HERE/usr/share/strasflow/api"
export NODE_ENV=production
export API_HOST=0.0.0.0
export PORT=3001
node dist/server.js &
API_PID=$!

sleep 2

cd "$HERE/usr/share/strasflow/web"
export PORT=3456
export API_URL=http://localhost:3001/api
node node_modules/.bin/react-router-serve build/server/index.js &
WEB_PID=$!

sleep 2

xdg-open "http://localhost:3456" 2>/dev/null || sensible-browser "http://localhost:3456" 2>/dev/null

echo "Stras' Flow démarre..."
trap "kill $API_PID $WEB_PID 2>/dev/null" EXIT INT TERM
wait
EOF

chmod +x "$BUILD_DIR/AppRun"

# Copier l'icône
if [ -f "web/build/client/icon.png" ]; then
    cp web/build/client/icon.png "$BUILD_DIR/strasflow.png"
fi

# Créer le fichier .desktop
cat > "$BUILD_DIR/strasflow.desktop" << EOF
[Desktop Entry]
Name=Stras' Flow
Comment=Application de gestion de flux
Exec=AppRun
Icon=strasflow
Terminal=true
Type=Application
Categories=Utility;Office;
EOF

# Télécharger appimagetool si nécessaire
if [ ! -f "/tmp/appimagetool" ]; then
    echo -e "${BLUE}📥 Téléchargement appimagetool...${NC}"
    wget -q -O /tmp/appimagetool https://github.com/AppImage/AppImageKit/releases/download/continuous/appimagetool-x86_64.AppImage
    chmod +x /tmp/appimagetool
fi

# Construire l'AppImage
echo -e "${BLUE}🔨 Étape 5/5: Construction de l'AppImage...${NC}"
cd /tmp
ARCH=x86_64 /tmp/appimagetool --no-appstream "${APP_NAME}.AppDir" "$OLDPWD/artifacts/linux/${APP_NAME}-${VERSION}-x86_64.AppImage" 2>&1 | grep -v "WARNING" || true
cd "$OLDPWD"

rm -rf "$BUILD_DIR"

echo -e "${GREEN}✅ AppImage créée${NC}"

# ═══════════════════════════════════════════════════════
# RÉSUMÉ FINAL
# ═══════════════════════════════════════════════════════

echo ""
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}✅ Tous les installeurs Linux ont été créés !${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "${GREEN}📦 Artifacts disponibles :${NC}"
ls -lh artifacts/linux/
echo ""
echo -e "${BLUE}Installation :${NC}"
echo "  • .deb     → sudo dpkg -i artifacts/linux/${PKG_NAME}_${VERSION}_${ARCH}.deb"
echo "  • AppImage → chmod +x artifacts/linux/${APP_NAME}-${VERSION}-x86_64.AppImage"
echo "             → ./artifacts/linux/${APP_NAME}-${VERSION}-x86_64.AppImage"
echo ""
