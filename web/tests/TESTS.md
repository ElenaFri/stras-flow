# Tests Unitaires - Web

## Configuration

Les tests utilisent **Vitest** avec les librairies suivantes :
- `@testing-library/react` - Tests de composants React
- `@testing-library/jest-dom` - Matchers personnalisés
- `jsdom` - Environnement DOM simulé
- `@vitest/coverage-v8` - Couverture de code

## Installation

```bash
cd web
npm install
```

## Exécution des tests

### Lancer tous les tests
```bash
npm test
```

### Mode watch (relance automatique)
```bash
npm run test:watch
```

### Interface UI (navigateur)
```bash
npm run test:ui
```

### Avec couverture
```bash
npm test -- --coverage
```

## Debug

### Voir les détails d'un test
```bash
npm test -- --reporter=verbose
```

### Exécuter un seul fichier
```bash
npm test SearchBar.test.tsx
```

### Mode debug
```bash
npm test -- --inspect-brk
```
