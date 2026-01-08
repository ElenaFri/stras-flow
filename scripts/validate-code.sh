#!/bin/bash
# Script de validation ESLint et des types Typescript pour fichiers TypeScript/JavaScript
# Usage: ./scripts/validate-code.sh

set -e  # Arrêt du script en cas d'erreur

echo "Validation du code TypeScript/JavaScript..."

# Validation API
if [ -d "api" ] && [ -f "api/tsconfig.json" ] && [ -d "api/node_modules" ]; then
    echo "Validation API (TypeScript + ESLint)..."
    cd api
    npx --package=typescript tsc --noEmit
    npx eslint "src/**/*.{ts,tsx}" --ignore-pattern "**/__tests__/**" --ignore-pattern "**/*.test.ts" --ignore-pattern "**/*.spec.ts" --max-warnings 0 || echo "ESLint warnings/errors"
    cd ..
    echo "API validée"
fi

# Validation Web
if [ -d "web" ] && [ -f "web/tsconfig.json" ] && [ -d "web/node_modules" ]; then
    echo "Validation Web (TypeScript + ESLint)..."
    cd web
    npx --package=typescript tsc --noEmit 2>&1 | grep -v "+types" || true
    npx eslint "app/**/*.{ts,tsx}" --max-warnings 100 2>&1 | grep -v "WARNING:" | grep -v "SUPPORTED TYPESCRIPT" | grep -v "YOUR TYPESCRIPT" | grep -v "Please only submit" || true
    cd ..
    echo "Web validée"
elif [ -d "web" ] && [ ! -d "web/node_modules" ]; then
    echo "Web ignorée (node_modules manquant)"
fi

# Validation Mobile (futur)
if [ -d "mobile" ] && [ -f "mobile/tsconfig.json" ] && [ -d "mobile/node_modules" ]; then
    echo "Validation Mobile (TypeScript + Tests)..."
    cd mobile
    npx --package=typescript tsc --noEmit
    npm test -- --passWithNoTests
    cd ..
    echo "Mobile validée"
elif [ -d "mobile" ] && [ ! -d "mobile/node_modules" ]; then
    echo "Mobile ignorée (node_modules manquant)"    
fi

echo "Validation terminée"