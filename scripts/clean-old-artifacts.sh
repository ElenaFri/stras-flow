#!/bin/bash

# Script pour nettoyer les artifacts GitLab de plus de X jours
# Usage: ./clean-old-artifacts.sh [PROJECT_ID] [DAYS_OLD]
# Nécessite GITLAB_TOKEN dans l'environnement

set -e

PROJECT_ID="${1:-}"
DAYS_OLD="${2:-7}"
GITLAB_URL="${CI_SERVER_URL:-https://gitlab.com}"
GITLAB_TOKEN="${GITLAB_TOKEN:-}"

if [ -z "$PROJECT_ID" ]; then
  echo "❌ Usage: $0 <PROJECT_ID> [DAYS_OLD]"
  echo "Example: $0 12345 7"
  echo ""
  echo "PROJECT_ID: ID du projet GitLab"
  echo "DAYS_OLD: Supprimer les artifacts de plus de X jours (défaut: 7)"
  echo ""
  echo "Nécessite la variable d'environnement GITLAB_TOKEN"
  exit 1
fi

if [ -z "$GITLAB_TOKEN" ]; then
  echo "❌ Variable d'environnement GITLAB_TOKEN manquante"
  echo "Créez un token avec les permissions api dans GitLab : Settings > Access Tokens"
  exit 1
fi

echo "🔍 Recherche des jobs avec artifacts pour le projet $PROJECT_ID..."
echo "📅 Suppression des artifacts de plus de $DAYS_OLD jours"
echo ""

# Date limite (en secondes depuis epoch)
DATE_LIMIT=$(date -d "$DAYS_OLD days ago" +%s)

# Récupérer tous les jobs avec artifacts (pagination)
PAGE=1
PER_PAGE=100
TOTAL_DELETED=0
TOTAL_SIZE=0

while true; do
  echo "📄 Page $PAGE..."
  
  JOBS=$(curl -s --header "PRIVATE-TOKEN: $GITLAB_TOKEN" \
    "$GITLAB_URL/api/v4/projects/$PROJECT_ID/jobs?per_page=$PER_PAGE&page=$PAGE&scope[]=success&scope[]=failed")
  
  # Si la page est vide, on arrête
  if [ "$JOBS" == "[]" ]; then
    break
  fi
  
  # Parser les jobs et supprimer les artifacts anciens
  echo "$JOBS" | jq -r '.[] | select(.artifacts_file != null) | "\(.id)|\(.created_at)|\(.artifacts_file.size // 0)"' | while IFS='|' read -r JOB_ID CREATED_AT SIZE; do
    # Convertir la date de création en timestamp
    JOB_DATE=$(date -d "$CREATED_AT" +%s)
    
    if [ "$JOB_DATE" -lt "$DATE_LIMIT" ]; then
      SIZE_MB=$((SIZE / 1024 / 1024))
      echo "  🗑️  Suppression des artifacts du job $JOB_ID (créé le $CREATED_AT, ${SIZE_MB}MB)..."
      
      curl -s --request DELETE --header "PRIVATE-TOKEN: $GITLAB_TOKEN" \
        "$GITLAB_URL/api/v4/projects/$PROJECT_ID/jobs/$JOB_ID/artifacts" > /dev/null
      
      TOTAL_DELETED=$((TOTAL_DELETED + 1))
      TOTAL_SIZE=$((TOTAL_SIZE + SIZE))
    fi
  done
  
  PAGE=$((PAGE + 1))
done

TOTAL_SIZE_MB=$((TOTAL_SIZE / 1024 / 1024))
echo ""
echo "✅ Nettoyage terminé !"
echo "   Jobs nettoyés: $TOTAL_DELETED"
echo "   Espace libéré: ${TOTAL_SIZE_MB}MB"
