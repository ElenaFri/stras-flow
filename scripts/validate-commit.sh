#!/bin/bash

# Script de validation des Conventional Commits pour StrasFlow
# Usage: ./scripts/validate-commit.sh

set -e  # Arrêt en cas d'erreur
echo "Le pipeline fonctionne !"

#echo "Validation du message de commit selon Conventional Commits..."

# Récupérer le message du dernier commit
#COMMIT_MESSAGE=$(git log -1 --pretty=%B | head -n1)
#echo "Message de commit: $COMMIT_MESSAGE"

# Pattern pour Conventional Commits
# Formats acceptés : type: description, type(scope): description, type!: description, type(scope)!: description
#PATTERN="^(feat|fix|docs|style|refactor|test|chore|perf|ci|build|revert)(\(.+\))?!?:\s.{1,50}"

#if echo "$COMMIT_MESSAGE" | grep -Eq "$PATTERN"; then
#  echo "Message de commit valide selon Conventional Commits"
#  echo "Type détecté: $(echo "$COMMIT_MESSAGE" | cut -d':' -f1)"
#  exit 0
#else
#  echo "Message de commit invalide !"
#  echo ""
#  echo "Format attendu selon Conventional Commits :"
#  echo "  feat: nouvelle fonctionnalité"
#  echo "  fix: correction de bug"
#  echo "  docs: mise à jour documentation"
#  echo "  style: formatage, pas de changement de logique"
#  echo "  refactor: refactoring du code"
#  echo "  test: ajout ou modification de tests"
#  echo "  chore: tâches de maintenance"
#  echo "  perf: amélioration des performances"
#  echo "  ci: modifications CI/CD"
#  echo "  build: modifications du système de build"
#  echo "  revert: annulation d'un commit précédent"
#  echo ""
#  echo "Exemples valides :"
#  echo "  feat: ajout de la carte interactive"
#  echo "  fix(auth): correction du login utilisateur"
#  echo "  docs: mise à jour du README"
#  echo "  feat(map)!: breaking change sur l'API cartes"
#  echo ""
#  echo "Votre commit: '$COMMIT_MESSAGE'"
#  exit 1
#fi