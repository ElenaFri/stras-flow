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

echo -e "${BLUE}🔨 Étape 1/3: Installation des dépendances...${NC}"

# Installer les dépendances en parallèle
(cd api && npm ci --prefer-offline --no-audit) &
API_INSTALL_PID=$!

(cd web && npm ci --prefer-offline --no-audit) &
WEB_INSTALL_PID=$!

# Attendre la fin des installations
wait $API_INSTALL_PID
wait $WEB_INSTALL_PID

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
cat > .env.build << EOF
DATABASE_URL=file:./data/stras-flow.db
JWT_SECRET=build-secret
API_PORT=4000
EOF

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
    echo "Fichiers .db trouvés :"
    find . -name "*.db" -type f
    exit 1
fi
cd ..

# Optimiser les node_modules de l'API
echo -e "${BLUE}  Optimisation des dépendances API...${NC}"
cd api
# Réinstaller uniquement les dépendances de production (sans devDependencies)
rm -rf node_modules
npm ci --omit=dev --prefer-offline --no-audit
# Nettoyer les fichiers inutiles pour réduire la taille
find node_modules -type d -name '.cache' -o -name 'test' -o -name 'tests' -o -name '.github' -o -name '.git' | xargs rm -rf 2>/dev/null || true
find node_modules -type f \( -name '*.md' -o -name 'LICENSE*' -o -name '*.txt' -o -name 'CHANGELOG*' \) -delete 2>/dev/null || true
cd ..

# Optimiser les node_modules du web
echo -e "${BLUE}  Optimisation des dépendances Web...${NC}"
cd web
rm -rf node_modules
npm ci --omit=dev --prefer-offline --no-audit
# Nettoyer les fichiers inutiles
find node_modules -type d -name '.cache' -o -name 'test' -o -name 'tests' -o -name '.github' -o -name '.git' | xargs rm -rf 2>/dev/null || true
find node_modules -type f \( -name '*.md' -o -name 'LICENSE*' -o -name '*.txt' -o -name 'CHANGELOG*' \) -delete 2>/dev/null || true
cd ..

# ═══════════════════════════════════════════════════════
# ÉTAPE 2 : CRÉATION DU PACKAGE .DEB
# ═══════════════════════════════════════════════════════

echo -e "${YELLOW}📦 Étape 3/3: Création des packages...${NC}"
echo -e "${BLUE}  → Package .deb${NC}"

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
# Copier la base de données par défaut pré-initialisée
cp api/stras-flow.db.default "$BUILD_DIR/opt/strasflow/api/"

# Créer un fichier .env de production
cat > "$BUILD_DIR/opt/strasflow/api/.env" << 'ENVEOF'
NODE_ENV=production
DATABASE_URL=file:./data/stras-flow.db
JWT_SECRET=change-this-secret-in-production
API_PORT=4000
ENVEOF

# Copier le frontend
mkdir -p "$BUILD_DIR/opt/strasflow/web/build/client"
mkdir -p "$BUILD_DIR/opt/strasflow/web/build/server"
cp -r web/build/client/* "$BUILD_DIR/opt/strasflow/web/build/client/"
cp -r web/build/server/* "$BUILD_DIR/opt/strasflow/web/build/server/"

# Copier server.js et package.json
cp web/server.js "$BUILD_DIR/opt/strasflow/web/"
cp web/package.json "$BUILD_DIR/opt/strasflow/web/"

# Copier les node_modules du web (nécessaire pour react-router-serve)
echo -e "${BLUE}  Copie des node_modules web...${NC}"
cp -r web/node_modules "$BUILD_DIR/opt/strasflow/web/"

# Supprimer les tuiles du build car elles seront dans tiles.tar.gz
if [ -d "$BUILD_DIR/opt/strasflow/web/build/client/tiles" ]; then
    chmod -R u+w "$BUILD_DIR/opt/strasflow/web/build/client/tiles" 2>/dev/null || true
    rm -rf "$BUILD_DIR/opt/strasflow/web/build/client/tiles" 2>/dev/null || true
fi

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
set -e

cd "$(dirname "$0")"

# Fonction pour nettoyer les ports
cleanup_ports() {
    echo "🧹 Vérification des ports..."
    
    # Méthode 1: lsof (si disponible)
    if command -v lsof >/dev/null 2>&1; then
        lsof -ti:4000 2>/dev/null | xargs -r kill -9 2>/dev/null || true
        lsof -ti:3000 2>/dev/null | xargs -r kill -9 2>/dev/null || true
    fi
    
    # Méthode 2: fuser (alternative à lsof)
    if command -v fuser >/dev/null 2>&1; then
        fuser -k 4000/tcp 2>/dev/null || true
        fuser -k 3000/tcp 2>/dev/null || true
    fi
    
    # Méthode 3: pkill sur les processus node
    pkill -9 -f "node.*dist/src/server.js" 2>/dev/null || true
    pkill -9 -f "node.*react-router-serve" 2>/dev/null || true
    
    # Attendre que les ports se libèrent
    sleep 3
    
    # Vérifier si les ports sont vraiment libres
    if command -v lsof >/dev/null 2>&1; then
        if lsof -ti:4000 >/dev/null 2>&1 || lsof -ti:3000 >/dev/null 2>&1; then
            echo "⚠️  ATTENTION: Les ports sont toujours occupés"
            echo "   Exécutez: sudo lsof -ti:4000 | xargs sudo kill -9"
            echo "             sudo lsof -ti:3000 | xargs sudo kill -9"
            echo ""
            read -p "Appuyez sur Entrée pour continuer quand même ou Ctrl+C pour annuler..."
        fi
    fi
}

# Nettoyer les ports au démarrage
cleanup_ports

# Décompresser les tuiles au premier lancement si nécessaire
if [ -f "web/tiles.tar.gz" ] && [ ! -d "web/tiles" ]; then
    echo "🗺️  Première exécution : extraction des tuiles cartographiques..."
    tar -xzf web/tiles.tar.gz -C web/
    rm -f web/tiles.tar.gz
    echo "✅ Tuiles extraites"
fi

# Démarrer l'API en arrière-plan
echo "🚀 Démarrage de l'API..."
cd api
export NODE_ENV=production
export API_HOST=0.0.0.0
export PORT=4000
export DATABASE_URL="file:./data/stras-flow.db"

# Vérifier que le fichier existe
if [ ! -f "dist/src/server.js" ]; then
    echo "❌ ERREUR: dist/src/server.js introuvable"
    echo "Appuyez sur Entrée pour fermer..."
    read
    exit 1
fi

node dist/src/server.js 2>&1 | tee /tmp/strasflow-api.log &
API_PID=$!

# Attendre que l'API démarre
sleep 3

# Vérifier que l'API tourne
if ! kill -0 $API_PID 2>/dev/null; then
    echo "❌ ERREUR: L'API n'a pas démarré. Voir /tmp/strasflow-api.log"
    cat /tmp/strasflow-api.log
    echo "Appuyez sur Entrée pour fermer..."
    read
    exit 1
fi

# Démarrer le serveur web Node.js
echo "🌐 Démarrage du serveur web..."
cd ../web
export PORT=3000
export API_URL=http://127.0.0.1:4000/api

npx react-router-serve ./build/server/index.js 2>&1 | tee /tmp/strasflow-web.log &
WEB_PID=$!

# Attendre que le serveur web démarre
sleep 3

# Vérifier que le web tourne
if ! kill -0 $WEB_PID 2>/dev/null; then
    echo "❌ ERREUR: Le serveur web n'a pas démarré. Voir /tmp/strasflow-web.log"
    cat /tmp/strasflow-web.log
    kill $API_PID 2>/dev/null
    echo "Appuyez sur Entrée pour fermer..."
    read
    exit 1
fi

# Fonction pour arrêter proprement l'application
cleanup_and_exit() {
    echo ""
    echo "🛑 Arrêt de Stras' Flow..."
    kill $API_PID $WEB_PID 2>/dev/null || true
    # Nettoyer les ports une dernière fois
    lsof -ti:4000 2>/dev/null | xargs -r kill -9 2>/dev/null || true
    lsof -ti:3000 2>/dev/null | xargs -r kill -9 2>/dev/null || true
    echo "✅ Ports libérés"
    exit 0
}

# Cleanup à la fin
trap cleanup_and_exit EXIT INT TERM

# Ouvrir dans le navigateur par défaut
xdg-open "http://localhost:3000" 2>/dev/null || sensible-browser "http://localhost:3000" 2>/dev/null

echo "✅ Stras' Flow est démarré !"
echo "📱 Application: http://localhost:3000"
echo "🔧 API: http://localhost:4000"
echo ""
echo "💡 Appuyez sur Ctrl+C ou fermez cette fenêtre pour arrêter l'application"
echo "   (Les ports 3000 et 4000 seront automatiquement libérés)"
echo ""

# Surveiller les processus et arrêter si l'un plante
while kill -0 $API_PID 2>/dev/null && kill -0 $WEB_PID 2>/dev/null; do
    sleep 2
done

echo "⚠️  Un des services s'est arrêté"
cleanup_and_exit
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

# Créer le script postinst pour gérer les mises à jour
cat > "$BUILD_DIR/DEBIAN/postinst" << 'EOF'
#!/bin/bash
set -e

# Augmenter la limite de watchers pour éviter les erreurs ENOSPC
if ! grep -q "fs.inotify.max_user_watches" /etc/sysctl.conf 2>/dev/null; then
    echo "fs.inotify.max_user_watches=524288" >> /etc/sysctl.conf
    sysctl -p >/dev/null 2>&1 || true
fi

# Si c'est une mise à jour et qu'il y a un backup de la DB
if [ -f /opt/strasflow/api/data/stras-flow.db.backup ]; then
    mv /opt/strasflow/api/data/stras-flow.db.backup /opt/strasflow/api/data/stras-flow.db
fi

# Créer le dossier data s'il n'existe pas
mkdir -p /opt/strasflow/api/data

# Si pas de base de données, copier celle par défaut (pré-initialisée)
if [ ! -f /opt/strasflow/api/data/stras-flow.db ] && [ -f /opt/strasflow/api/stras-flow.db.default ]; then
    echo "Installation de la base de données..."
    cp /opt/strasflow/api/stras-flow.db.default /opt/strasflow/api/data/stras-flow.db
fi

# Donner les permissions d'écriture à tous les utilisateurs
chmod 777 /opt/strasflow/api/data
chmod 666 /opt/strasflow/api/data/stras-flow.db 2>/dev/null || true

# Si les tuiles existent déjà (mise à jour), supprimer l'archive inutile
if [ -d /opt/strasflow/web/tiles ] && [ -f /opt/strasflow/web/tiles.tar.gz ]; then
    echo "Tuiles déjà présentes, suppression de l'archive..."
    rm -f /opt/strasflow/web/tiles.tar.gz
fi

echo "Installation de Stras' Flow terminée."
exit 0
EOF
chmod +x "$BUILD_DIR/DEBIAN/postinst"

# Créer le script prerm pour sauvegarder la DB avant désinstallation/mise à jour
cat > "$BUILD_DIR/DEBIAN/prerm" << 'EOF'
#!/bin/bash
set -e

# Sauvegarder la base de données avant mise à jour
if [ "$1" = "upgrade" ] && [ -f /opt/strasflow/api/data/stras-flow.db ]; then
    echo "Sauvegarde de la base de données..."
    cp /opt/strasflow/api/data/stras-flow.db /opt/strasflow/api/data/stras-flow.db.backup
fi

exit 0
EOF
chmod +x "$BUILD_DIR/DEBIAN/prerm"

# Construire le .deb
echo -e "${BLUE}  Taille du package:${NC}"
du -sh "$BUILD_DIR"
# Utiliser gzip au lieu de xz pour accélérer l'installation (au prix d'un fichier plus gros)
dpkg-deb --build -Zgzip "$BUILD_DIR"

# Déplacer le .deb et nettoyer immédiatement
mkdir -p artifacts/linux
mv "${BUILD_DIR}.deb" "artifacts/linux/${PKG_NAME}_${VERSION}_${ARCH}.deb"
rm -rf "$BUILD_DIR"

echo -e "${GREEN}✅ Package .deb créé${NC}"

# ═══════════════════════════════════════════════════════
# ÉTAPE 3 : CRÉATION DE L'APPIMAGE
# ═══════════════════════════════════════════════════════

echo -e "${BLUE}  → AppImage${NC}"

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
cp api/stras-flow.db.default "$BUILD_DIR/usr/share/strasflow/api/"

# Créer un fichier .env de production pour l'AppImage
cat > "$BUILD_DIR/usr/share/strasflow/api/.env" << 'ENVEOF'
NODE_ENV=production
DATABASE_URL=file:./data/stras-flow.db
JWT_SECRET=change-this-secret-in-production
API_PORT=4000
ENVEOF

# Copier le frontend
mkdir -p "$BUILD_DIR/usr/share/strasflow/web/build/client"
mkdir -p "$BUILD_DIR/usr/share/strasflow/web/build/server"
cp -r web/build/client/* "$BUILD_DIR/usr/share/strasflow/web/build/client/"
cp -r web/build/server/* "$BUILD_DIR/usr/share/strasflow/web/build/server/"

# Copier server.js et package.json
cp web/server.js "$BUILD_DIR/usr/share/strasflow/web/"
cp web/package.json "$BUILD_DIR/usr/share/strasflow/web/"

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

# Fonction pour nettoyer les ports
cleanup_ports() {
    echo "🧹 Nettoyage des ports 3000 et 4000..."
    
    # Méthode 1: fuser avec SIGKILL (-9)
    fuser -k -9 4000/tcp 2>/dev/null || true
    fuser -k -9 3000/tcp 2>/dev/null || true
    
    # Méthode 2: tuer tous les processus node et StrasFlow
    pkill -9 -f "strasflow|node.*server.js|react-router-serve" 2>/dev/null || true
    
    # Attendre que les ports se libèrent
    for i in {1..5}; do
        if ! fuser 4000/tcp 2>/dev/null && ! fuser 3000/tcp 2>/dev/null; then
            echo "✅ Ports libérés"
            return 0
        fi
        sleep 1
    done
    
    echo "⚠️  Attention: certains ports peuvent encore être occupés"
}

# Nettoyer les ports au démarrage
cleanup_ports

# Répertoire de données utilisateur (accessible en écriture)
DATA_DIR="$HOME/.local/share/strasflow"
mkdir -p "$DATA_DIR/web"
mkdir -p "$DATA_DIR/api"
mkdir -p "$DATA_DIR/api/photos"

# Créer la base de données si elle n'existe pas (vide, avec juste le schéma)
if [ ! -f "$DATA_DIR/api/stras-flow.db" ]; then
    echo "📦 Première exécution : création de la base de données..."
    cd "$HERE/usr/share/strasflow/api"
    DATABASE_URL="file:$DATA_DIR/api/stras-flow.db" npx prisma migrate deploy
    echo "🌱 Initialisation des données par défaut..."
    DATABASE_URL="file:$DATA_DIR/api/stras-flow.db" npx prisma db seed
    echo "✅ Base de données créée avec données initiales"
fi

# Décompresser les tuiles au premier lancement si nécessaire
if [ -f "$HERE/usr/share/strasflow/web/tiles.tar.gz" ] && [ ! -d "$DATA_DIR/web/tiles" ]; then
    echo "🗺️  Première exécution : extraction des tuiles cartographiques..."
    tar -xzf "$HERE/usr/share/strasflow/web/tiles.tar.gz" -C "$DATA_DIR/web/"
    echo "✅ Tuiles extraites dans $DATA_DIR/web/tiles"
fi

cd "$HERE/usr/share/strasflow/api"
export NODE_ENV=production
export API_HOST=0.0.0.0
export DATABASE_URL="file:$DATA_DIR/api/stras-flow.db"
export PHOTOS_PATH="$DATA_DIR/api/photos"
export PORT=4000
node dist/src/server.js &
API_PID=$!

sleep 2

cd "$HERE/usr/share/strasflow/web"
export PORT=3000
export API_URL=http://127.0.0.1:4000/api
# Créer un lien symbolique vers les tuiles dans le répertoire utilisateur
if [ ! -L "tiles" ] && [ -d "$DATA_DIR/web/tiles" ]; then
    ln -sf "$DATA_DIR/web/tiles" tiles
fi
npx react-router-serve ./build/server/index.js &
WEB_PID=$!

sleep 2

xdg-open "http://localhost:3000" 2>/dev/null || sensible-browser "http://localhost:3000" 2>/dev/null

echo "Stras' Flow démarre..."

# Fonction de nettoyage à la fermeture
cleanup_on_exit() {
    echo ""
    echo "🛑 Arrêt de Stras' Flow..."
    kill $API_PID $WEB_PID 2>/dev/null || true
    sleep 1
    # Libérer les ports brutalement
    fuser -k -9 4000/tcp 2>/dev/null || true
    fuser -k -9 3000/tcp 2>/dev/null || true
    pkill -9 -f "node.*server.js|react-router-serve" 2>/dev/null || true
    echo "✅ Ports libérés"
}

trap cleanup_on_exit EXIT INT TERM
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

# Utiliser --appimage-extract-and-run pour GitLab CI (pas de FUSE)
if [ -n "$CI" ]; then
    ARCH=x86_64 /tmp/appimagetool --appimage-extract-and-run --no-appstream "${APP_NAME}.AppDir" "$OLDPWD/artifacts/linux/${APP_NAME}-${VERSION}-x86_64.AppImage" 2>&1 | grep -v "WARNING" || true
else
    ARCH=x86_64 /tmp/appimagetool --no-appstream "${APP_NAME}.AppDir" "$OLDPWD/artifacts/linux/${APP_NAME}-${VERSION}-x86_64.AppImage" 2>&1 | grep -v "WARNING" || true
fi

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
