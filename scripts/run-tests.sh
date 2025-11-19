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

# Vérifier si les fichier test existent
if ! find . -type f \( -name "*.test.*" -o -name "*.spec.*" \) | grep -q . ; then
  echo "Aucun fichier de test trouvé - tests ignorés"
  exit 0
fi

# Exécuter avec coverage au format lcov
echo "Exécution des tests avec couverture lcov..."
CI=true npm test -- --coverage --coverageReporters=text --coverageReporters=lcov
mkdir -p coverage

echo "Tests terminés avec succès"