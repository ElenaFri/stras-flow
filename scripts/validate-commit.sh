#!/bin/bash

# Script de validation des Conventional Commits pour StrasFlow
# Usage: ./scripts/validate-commit.sh

set -e  # Arrêt en cas d'erreur

echo "Validation du message de commit selon Conventional Commits..."

# Configurer safe.directory pour GitLab CI
git config --global --add safe.directory '*' 2>/dev/null || true

# Récupérer le message du dernier commit
COMMIT_MESSAGE=$(git log -1 --pretty=%B | head -n1)
echo "Message de commit: $COMMIT_MESSAGE"

# Pattern pour Conventional Commits + Merge commits
# Formats acceptés : 
# - Conventional: type: description, type(scope): description, type!: description, type(scope)!: description
# - Merge commits: Merge branch 'feature/xxx' into 'main', Merge pull request #123
CONVENTIONAL_PATTERN="^(feat|fix|docs|style|refactor|test|chore|perf|ci|build|revert)(\(.+\))?!?:\s.{1,50}"
MERGE_PATTERN="^Merge\s+(branch|pull\s+request)"

if echo "$COMMIT_MESSAGE" | grep -Eq "$CONVENTIONAL_PATTERN"; then
  echo "Message de commit valide selon Conventional Commits"
  echo "Type détecté: $(echo "$COMMIT_MESSAGE" | cut -d':' -f1)"
  exit 0
elif echo "$COMMIT_MESSAGE" | grep -Eq "$MERGE_PATTERN"; then
  echo "Message de merge automatique accepté"
  echo "Type détecté: Merge commit"
  exit 0
else
  echo "Message de commit invalide !"
  echo ""
  echo "Format attendu selon Conventional Commits :"
  echo "  feat: nouvelle fonctionnalité"
  echo "  fix: correction de bug"
  echo "  docs: mise à jour documentation"
  echo "  style: formatage, pas de changement de logique"
  echo "  refactor: refactoring du code"
  echo "  test: ajout ou modification de tests"
  echo "  chore: tâches de maintenance"
  echo "  perf: amélioration des performances"
  echo "  ci: modifications CI/CD"
  echo "  build: modifications du système de build"
  echo "  revert: annulation d'un commit précédent"
  echo ""
  echo "Les messages de merge automatique (GitLab/GitHub) sont aussi acceptés"
  echo ""
  echo "Exemples valides :"
  echo "  feat: ajout de la carte interactive"
  echo "  fix(auth): correction du login utilisateur"
  echo "  docs: mise à jour du README"
  echo "  feat(map)!: breaking change sur l'API cartes"
  echo ""
  echo "Votre commit: '$COMMIT_MESSAGE'"
  exit 1
fi