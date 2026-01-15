#!/bin/bash
set -e

# Couleurs
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}  Build Package macOS - Stras' Flow              ${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

VERSION="2.0.0"
BUILD_DIR="artifacts/macos/StrasFlow.app/Contents"

# Créer le répertoire de build
rm -rf artifacts/macos
mkdir -p "$BUILD_DIR/MacOS"
mkdir -p "$BUILD_DIR/Resources/api"
mkdir -p "$BUILD_DIR/Resources/web"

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

echo -e "${YELLOW}📦 Étape 3/3: Création du package macOS...${NC}"

# Copier l'API buildée (node_modules optimisés)
echo -e "${BLUE}  Copie de l'API...${NC}"
cp -r api/dist "$BUILD_DIR/Resources/api/"
cp -r api/node_modules "$BUILD_DIR/Resources/api/"
cp api/package.json "$BUILD_DIR/Resources/api/"
cp -r api/prisma "$BUILD_DIR/Resources/api/"
cp -r api/public "$BUILD_DIR/Resources/api/"
cp api/stras-flow.db.default "$BUILD_DIR/Resources/api/"

# Créer un fichier .env de production
cat > "$BUILD_DIR/Resources/api/.env" << 'ENVEOF'
NODE_ENV=production
DATABASE_URL=file:./data/stras-flow.db
JWT_SECRET=change-this-secret-in-production
API_PORT=4000
ENVEOF

# Copier le WEB buildé
echo -e "${BLUE}  Copie du Web...${NC}"
mkdir -p "$BUILD_DIR/Resources/web/build/client"
mkdir -p "$BUILD_DIR/Resources/web/build/server"
cp -r web/build/client/* "$BUILD_DIR/Resources/web/build/client/"
cp -r web/build/server/* "$BUILD_DIR/Resources/web/build/server/"
cp web/server.js "$BUILD_DIR/Resources/web/"
cp web/package.json "$BUILD_DIR/Resources/web/"
cp -r web/node_modules "$BUILD_DIR/Resources/web/"

# Supprimer les tuiles du build car elles seront dans tiles.tar.gz
if [ -d "$BUILD_DIR/Resources/web/build/client/tiles" ]; then
    chmod -R u+w "$BUILD_DIR/Resources/web/build/client/tiles" 2>/dev/null || true
    rm -rf "$BUILD_DIR/Resources/web/build/client/tiles" 2>/dev/null || true
fi

# Compresser les tuiles et carte OSM
if [ -f "web/public/map.osm" ]; then
    cp web/public/map.osm "$BUILD_DIR/Resources/web/"
fi
if [ -d "web/public/tiles" ]; then
    echo -e "${BLUE}  Compression des tuiles...${NC}"
    tar -czf "$BUILD_DIR/Resources/web/tiles.tar.gz" -C web/public tiles/
    TILES_SIZE=$(du -sh web/public/tiles | cut -f1)
    COMPRESSED_SIZE=$(du -sh "$BUILD_DIR/Resources/web/tiles.tar.gz" | cut -f1)
    echo -e "${GREEN}  Tuiles compressées: $TILES_SIZE → $COMPRESSED_SIZE${NC}"
fi

# Créer le script de lancement principal
cat > "$BUILD_DIR/MacOS/StrasFlow" << 'EOF'
#!/bin/bash
set -e

# Aller dans le dossier Resources
cd "$(dirname "$0")/../Resources"

# Fonction pour nettoyer les ports
cleanup_ports() {
    echo "🧹 Vérification des ports..."
    
    # Méthode 1: lsof (si disponible)
    if command -v lsof >/dev/null 2>&1; then
        lsof -ti:4000 2>/dev/null | xargs kill -9 2>/dev/null || true
        lsof -ti:3000 2>/dev/null | xargs kill -9 2>/dev/null || true
    fi
    
    # Méthode 2: pkill sur les processus node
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

# Créer le dossier data s'il n'existe pas
mkdir -p api/data

# Copier la DB par défaut si elle n'existe pas
if [ ! -f "api/data/stras-flow.db" ] && [ -f "api/stras-flow.db.default" ]; then
    echo "📦 Installation de la base de données..."
    cp api/stras-flow.db.default api/data/stras-flow.db
fi

# Décompresser les tuiles au premier lancement
if [ -f "web/tiles.tar.gz" ] && [ ! -d "web/tiles" ]; then
    echo "🗺️  Extraction des tuiles cartographiques..."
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

node dist/src/server.js 2>&1 | tee /tmp/strasflow-api.log &
API_PID=$!

# Attendre que l'API démarre
sleep 3

# Vérifier que l'API tourne
if ! kill -0 $API_PID 2>/dev/null; then
    echo "❌ ERREUR: L'API n'a pas démarré"
    cat /tmp/strasflow-api.log
    exit 1
fi

# Démarrer le serveur web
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
    echo "❌ ERREUR: Le serveur web n'a pas démarré"
    cat /tmp/strasflow-web.log
    kill $API_PID 2>/dev/null
    exit 1
fi

# Fonction pour arrêter proprement l'application
cleanup_and_exit() {
    echo ""
    echo "🛑 Arrêt de Stras' Flow..."
    kill $API_PID $WEB_PID 2>/dev/null || true
    lsof -ti:4000 2>/dev/null | xargs -r kill -9 2>/dev/null || true
    lsof -ti:3000 2>/dev/null | xargs -r kill -9 2>/dev/null || true
    echo "✅ Ports libérés"
    exit 0
}

# Cleanup à la fin
trap cleanup_and_exit EXIT INT TERM

# Ouvrir dans le navigateur par défaut
open "http://localhost:3000" 2>/dev/null

echo "✅ Stras' Flow est démarré !"
echo "📱 Application: http://localhost:3000"
echo "🔧 API: http://localhost:4000"
echo ""
echo "💡 Appuyez sur Ctrl+C ou fermez cette fenêtre pour arrêter l'application"
echo ""

# Surveiller les processus
while kill -0 $API_PID 2>/dev/null && kill -0 $WEB_PID 2>/dev/null; do
    sleep 2
done

echo "⚠️  Un des services s'est arrêté"
cleanup_and_exit
EOF

chmod +x "$BUILD_DIR/MacOS/StrasFlow"

# Créer le fichier Info.plist
cat > "$BUILD_DIR/Info.plist" << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleName</key>
    <string>StrasFlow</string>
    <key>CFBundleDisplayName</key>
    <string>Stras' Flow</string>
    <key>CFBundleIdentifier</key>
    <string>com.strasflow.app</string>
    <key>CFBundleVersion</key>
    <string>2.0.0</string>
    <key>CFBundleShortVersionString</key>
    <string>2.0.0</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>CFBundleExecutable</key>
    <string>StrasFlow</string>
    <key>LSMinimumSystemVersion</key>
    <string>10.15</string>
    <key>NSHighResolutionCapable</key>
    <true/>
</dict>
</plist>
EOF

# Copier l'icône si disponible
if [ -f "web/build/client/icon.png" ]; then
    cp web/build/client/icon.png "$BUILD_DIR/Resources/"
fi

# Créer un README
cat > "artifacts/macos/README.txt" << 'EOF'
StrasFlow v2.0.0 - Application macOS

═══════════════════════════════════════════════════════════════

📋 PRÉREQUIS
- macOS 10.15 (Catalina) ou supérieur
- Node.js version 18 ou supérieure (https://nodejs.org)

📦 INSTALLATION
1. Déplacez StrasFlow.app dans votre dossier Applications
2. Double-cliquez sur StrasFlow.app
3. Si macOS bloque l'application (développeur non vérifié):
   - Ouvrez Préférences Système > Sécurité et confidentialité
   - Cliquez sur "Ouvrir quand même"

🚀 UTILISATION
L'application s'ouvrira automatiquement dans votre navigateur:
- Interface Web: http://localhost:3000
- API: http://localhost:4000

Pour arrêter l'application, fermez le Terminal qui s'est ouvert.

═══════════════════════════════════════════════════════════════
EOF

# Créer une archive ZIP ou DMG
echo -e "${BLUE}  Création de l'archive...${NC}"
cd artifacts/macos
if command -v zip &> /dev/null; then
    zip -q -r "StrasFlow-${VERSION}-macOS.zip" StrasFlow.app README.txt
    echo -e "${GREEN}✓ Archive créée: StrasFlow-${VERSION}-macOS.zip${NC}"
else
    echo -e "${YELLOW}⚠ zip non disponible, package créé dans: artifacts/macos/StrasFlow.app${NC}"
fi
cd ../..

echo -e "${BLUE}  Taille du package:${NC}"
du -sh artifacts/macos/

echo -e "${GREEN}✅ Build macOS terminé${NC}"
