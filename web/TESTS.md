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

## Structure

```
web/
├── app/
│   ├── components/
│   │   └── map/
│   │       ├── SearchBar.tsx
│   │       ├── SearchBar.test.tsx          
│   │       ├── ConfirmationPopup.tsx
│   │       ├── ConfirmationPopup.test.tsx  
│   │       ├── constants.ts
│   │       ├── constants.test.ts           
│   │       └── utils/
│   │           ├── searchHelpers.ts
│   │           ├── searchHelpers.test.ts   
│   │           ├── reverseGeocoding.ts
│   │           └── reverseGeocoding.test.ts 
├── vitest.config.ts                        
└── vitest.setup.ts                         
```

## Tests couverts

### Components
- **SearchBar** - Champ de recherche avec clear button
- **ConfirmationPopup** - Popup de confirmation d'ajout

### Utilities
- **searchHelpers** - Recherche multi-mots avec scoring
- **reverseGeocoding** - Recherche d'adresse la plus proche
- **constants** - Configuration API

## CI/CD

Les tests sont automatiquement lancés dans le pipeline GitLab :
- Stage: `test`
- Job: `unit-tests`
- Déclencheurs: modifications de fichiers `.ts`, `.tsx`, `.test.*`

### Artifacts générés
- Rapport JUnit : `junit.xml`
- Couverture LCOV : `coverage/lcov.info`
- Rapport HTML : `coverage/index.html`

### Badge de couverture
Le pipeline affiche automatiquement le pourcentage de couverture via regex :
```
'/All files[^|]*\|[^|]*\s+([\d\.]+)%/'
```

## Couverture actuelle

Les tests couvrent :
- Fonctions de recherche et filtrage
- Composants UI critiques
- Utilitaires de géocodage
- Configuration API

## Tests futurs

À ajouter :
- [ ] Tests d'intégration API (fetch mocking)
- [ ] Tests de snapshot des composants
- [ ] Tests des modals (POI, Equipment)
- [ ] Tests des exports (PDF, Excel)
- [ ] Tests du hook useDraggable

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

## Documentation

- [Vitest](https://vitest.dev/)
- [Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [Jest DOM](https://github.com/testing-library/jest-dom)
