#!/bin/bash
# Script pour exécuter les tests unitaires TypeScript/JavaScript
# Usage: ./scripts/run-tests.sh

set -e

echo "Exécution des tests unitaires..."

# Vérifier si package.json existe
if [ ! -f "package.json" ]; then
    echo "Aucun package.json trouvé - tests ignorés"
    exit 0
fi

# Vérifier si le script test existe dans package.json
if ! grep -q '"test"' package.json; then
    echo "Aucun script 'test' défini dans package.json - tests ignorés"
    exit 0
fi

# Exécuter avec coverage au format lcov
echo "Exécution des tests avec couverture lcov..."
npm run test -- --coverage --coverageReporters=text --coverageReporters=lcov --watchAll=false --ci

echo "Tests terminés avec succès"