#!/bin/bash
set -e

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
free -h

# Forcer les paramètres anti-OOM
cargo tauri build --target x86_64-pc-windows-gnu --verbose 2>&1 | tee build.log &
BUILD_PID=$!

# Monitoring de la RAM toutes les 30s pendant le build
while kill -0 $BUILD_PID 2>/dev/null; do
  echo "⏳ Build en cours... RAM disponible:"
  free -h | grep Mem
  sleep 30
done

wait $BUILD_PID
BUILD_EXIT=$?
echo "Build terminé avec exit code: $BUILD_EXIT"
free -h

if [ $BUILD_EXIT -ne 0 ]; then
  echo "❌ Build failed"
  cat build.log
  exit $BUILD_EXIT
fi

echo "===== Verifying .exe ====="
echo "Searching for NSIS installer..."
ls -lah target/x86_64-pc-windows-gnu/release/bundle/nsis/ || echo "NSIS directory not found"

echo "===== Copying artifacts ====="
mkdir -p ../artifacts
find target/x86_64-pc-windows-gnu/release/bundle/nsis/ -type f -name "*.exe" -exec cp -v {} ../artifacts/ \; || echo "❌ No NSIS .exe found"

cd ..
echo "===== Artifacts created ====="
ls -lah artifacts/
if [ -z "$(ls -A artifacts/)" ]; then
  echo "❌ ERROR: No artifacts created!"
  exit 1
fi

echo "✅ Build successful with $(ls artifacts/ | wc -l) artifact(s)"

# Créer un fichier dotenv avec les informations de build
echo "BUILD_VERSION=$(grep '"version"' src-tauri/Cargo.toml | head -1 | cut -d'"' -f2)" > build.env
echo "BUILD_DATE=$(date -Iseconds)" >> build.env
echo "BUILD_COMMIT=${CI_COMMIT_SHORT_SHA}" >> build.env
cat build.env
