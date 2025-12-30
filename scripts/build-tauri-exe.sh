#!/bin/bash
set -e

# Créer le dossier artifacts dès le début
mkdir -p artifacts

# Créer build.env dès le début avec un statut par défaut
echo "BUILD_STATUS=started" > build.env
echo "BUILD_DATE=$(date -Iseconds)" >> build.env
echo "BUILD_COMMIT=${CI_COMMIT_SHORT_SHA:-unknown}" >> build.env

echo "===== Building web app ====="
cd web
npm ci --legacy-peer-deps
npm run build
cd ..

echo "===== Preparing Tauri structure ====="
mkdir -p dist
cp -r web/build/client/* dist/

echo "===== Building Windows .exe with Tauri ====="
cd src-tauri

# Build avec monitoring de la RAM
echo "🚀 Démarrage du build Tauri (mode économie de RAM)..."
if command -v free &> /dev/null; then
  free -h
else
  echo "(free command not available, skipping RAM check)"
fi

# Forcer les paramètres anti-OOM
cargo tauri build --target x86_64-pc-windows-gnu --verbose 2>&1 | tee build.log &
BUILD_PID=$!

# Monitoring de la RAM toutes les 30s pendant le build
while kill -0 $BUILD_PID 2>/dev/null; do
  echo "⏳ Build en cours..."
  if command -v free &> /dev/null; then
    echo "RAM disponible:"
    free -h | grep Mem
  fi
  sleep 30
done

wait $BUILD_PID
BUILD_EXIT=$?
echo "Build terminé avec exit code: $BUILD_EXIT"
if command -v free &> /dev/null; then
  free -h
fi

if [ $BUILD_EXIT -ne 0 ]; then
  echo "❌ Build failed"
  cat build.log
  echo "BUILD_STATUS=failed" > build.env
  echo "BUILD_DATE=$(date -Iseconds)" >> build.env
  echo "BUILD_COMMIT=${CI_COMMIT_SHORT_SHA:-unknown}" >> build.env
  echo "BUILD_ERROR=cargo_build_failed" >> build.env
  exit $BUILD_EXIT
fi

echo "===== Analyzing build log ====="
grep -i "bundle\|nsis\|error\|warning" build.log | tail -50 || echo "No relevant logs"
echo ""

echo "===== Verifying .exe ====="
echo "Searching for build outputs..."
ls -lah target/x86_64-pc-windows-gnu/release/ 2>/dev/null || echo "Release directory not found"
echo ""
echo "Checking if bundle directory exists..."
ls -lah target/x86_64-pc-windows-gnu/release/bundle/ 2>/dev/null || echo "Bundle directory not found"
echo ""
echo "Searching for all .exe files..."
find target/ -name "*.exe" -ls 2>/dev/null || echo "No .exe files found anywhere"
echo ""
echo "Checking target structure..."
find target/x86_64-pc-windows-gnu/release/ -type d -maxdepth 2 2>/dev/null || echo "Target structure not available"

echo "===== Copying artifacts ====="
# Le dossier artifacts existe déjà depuis le début du script

# Chercher l'exe dans différents emplacements possibles
if [ -d "target/x86_64-pc-windows-gnu/release/bundle/nsis" ]; then
  find target/x86_64-pc-windows-gnu/release/bundle/nsis/ -type f -name "*.exe" -exec cp -v {} ../artifacts/ \;
  echo "✅ Found NSIS installer"
elif [ -f "target/x86_64-pc-windows-gnu/release/strasflow.exe" ]; then
  cp -v target/x86_64-pc-windows-gnu/release/strasflow.exe ../artifacts/
  echo "✅ Found binary exe (no installer)"
else
  echo "❌ No NSIS installer or exe found"
  echo "Listing all files in release directory:"
  ls -lah target/x86_64-pc-windows-gnu/release/ 2>/dev/null || echo "Release dir not accessible"
fi

cd ..
echo "===== Artifacts created ====="
ls -lah artifacts/
if [ -z "$(ls -A artifacts/)" ]; then
  echo "❌ ERROR: No artifacts created!"
  echo "BUILD_STATUS=failed" > build.env
  echo "BUILD_DATE=$(date -Iseconds)" >> build.env
  echo "BUILD_COMMIT=${CI_COMMIT_SHORT_SHA:-unknown}" >> build.env
  echo "BUILD_ERROR=no_artifacts_found" >> build.env
  cat build.env
  exit 1
fi

echo "✅ Build successful with $(ls artifacts/ | wc -l) artifact(s)"

# Mettre à jour le fichier dotenv avec le statut de succès et la version
BUILD_VERSION=$(grep '"version"' src-tauri/Cargo.toml | head -1 | cut -d'"' -f2 || echo "unknown")
echo "BUILD_STATUS=success" > build.env
echo "BUILD_VERSION=${BUILD_VERSION}" >> build.env
echo "BUILD_DATE=$(date -Iseconds)" >> build.env
echo "BUILD_COMMIT=${CI_COMMIT_SHORT_SHA:-unknown}" >> build.env
cat build.env
