#!/bin/bash
# Script de validation ESLint pour fichiers TypeScript/JavaScript
# Usage: ./scripts/validate-code.sh

set -e  # Arrêt du script en cas d'erreur

echo "Validation du code TypeScript/JavaScript..."

# Vérification de la présence de fichiers TS/JS
if find . -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" | grep -q .; then
    echo "Fichiers trouvés, validation en cours..."
    
    # Création d'une config ESLint basique si inexistante
    if [ ! -f ".eslintrc.js" ] && [ ! -f ".eslintrc.json" ]; then
        echo "Création config ESLint temporaire..."
        cat > .eslintrc.js << 'EOF'
module.exports = {
  parser: '@typescript-eslint/parser',
  extends: [
    'eslint:recommended',
    '@typescript-eslint/recommended'
  ],
  rules: {
    'no-unused-vars': 'error',
    'no-console': 'warn',
    '@typescript-eslint/no-explicit-any': 'warn'
  }
};
EOF
    fi
    
    # Validation avec ESLint (zéro warning autorisé)
    echo "Lancement d'ESLint..."
    npx eslint "**/*.{ts,tsx,js,jsx}" --max-warnings 0
    
    echo "Validation du code réussie"
else
    echo "Aucun fichier TS/JS trouvé - validation ignorée"
fi

echo "Script de validation terminé"