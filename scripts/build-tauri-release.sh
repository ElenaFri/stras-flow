#!/bin/bash
set -e

echo "Building desktop for tag ${CI_COMMIT_TAG}"

echo "===== Building web app ====="
cd web
npm ci --legacy-peer-deps
npm run build
cd ..

echo "===== Preparing Tauri ====="
mkdir -p dist
cp -r web/build/client/* dist/

echo "===== Building with Tauri ====="
cd src-tauri
cargo tauri build --target x86_64-pc-windows-gnu --verbose

echo "===== Collecting artifacts ====="
mkdir -p ../artifacts
# Installeur NSIS Windows uniquement
find target/x86_64-pc-windows-gnu/release/bundle/nsis/ -type f -name "*.exe" -exec cp -v {} ../artifacts/ \; || echo "No NSIS .exe found"
cd ..

ls -lah artifacts/

# Envoi email si configuré
if [ -n "$SMTP_URL" ] && [ -n "$SMTP_TO" ]; then
  echo "📧 Sending email with download link..."
  SIZE=$(du -sh artifacts | cut -f1)
  
  cat > /tmp/email.txt <<EOF
From: ${SMTP_FROM}
To: ${SMTP_TO}
Subject: StrasFlow Release ${CI_COMMIT_TAG} - Build #${CI_PIPELINE_ID}

Build réussi pour la release ${CI_COMMIT_TAG}

Télécharger les installeurs (${SIZE}) :
${CI_PROJECT_URL}/-/jobs/${CI_JOB_ID}/artifacts/browse/artifacts/

Tag: ${CI_COMMIT_TAG}
Commit: ${CI_COMMIT_SHORT_SHA}
Pipeline: ${CI_PIPELINE_URL}
EOF
  
  CURL_CMD="curl --url \"$SMTP_URL\" --mail-from \"$SMTP_FROM\" --mail-rcpt \"$SMTP_TO\" --upload-file /tmp/email.txt"
  if [ -n "$SMTP_USER" ] && [ -n "$SMTP_PASS" ]; then
    CURL_CMD="$CURL_CMD --user \"$SMTP_USER:$SMTP_PASS\""
  fi
  eval "$CURL_CMD"
  echo "✅ Email envoyé à ${SMTP_TO}"
else
  echo "⚠️ Variables SMTP non configurées, email non envoyé"
fi
