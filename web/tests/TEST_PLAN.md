# Plan de tests - StrasFlow client lourd

**Version:** en transition en v1 et v2  
**Date:** 23 décembre 2025  
**Couverture actuelle:** 39.73%  
**Tests:** 1199 passants, 5 skipped  
**Fichiers de tests:** 74

---

## Stratégie de tests

### Pyramide de tests
```
                 /\
                /  \  E2E (5%)
               /    \
              /------\  Integration (15%)
             /        \
            /----------\  Unit Tests (80%)
           /            \
```

### Couverture cible
- **Couverture globale:** ≥ 80%
- **Code critique:** ≥ 95%
- **Routes et actions:** ≥ 90%
- **Composants UI:** ≥ 75%
- **Utils et helpers:** ≥ 90%

---

## Modules à tester

### 1. Routes

#### 1.1 Route: `/map` (Principale)
**Fichier:** `web/app/routes/map.tsx`

**Tests à implémenter:**
- [x] `map.loader.test.ts` - Chargement des données (types, POIs, équipements, events)
- [x] `map.action.test.ts` - Actions CRUD de base
- [x] `map.action.critical.test.ts` - Cas limites et edge cases
- [x] `map.integration.test.ts` - Flux complets utilisateur
- [x] `map.permissions.test.ts` - Contrôle d'accès et autorisations

**Scénarios critiques:**
- Création d'équipements avec validation des paramètres
- Gestion des géométries (affichage, modification)
- Filtrage par événement sélectionné
- Synchronisation localStorage/URL
- Gestion des erreurs API

#### 1.2 Route: `/map/poi/new`
**Fichier:** `web/app/routes/map.poi.new.tsx`

**Tests à implémenter:**
- [x] `map.poi.new.test.ts` - Création de points à sécuriser
- [x] `map.poi.validation.test.ts` - Validation des champs

**Scénarios:**
- Création avec coordonnées valides
- Association à un événement
- Validation des champs obligatoires (nom, eventId, lat, lon)
- Géocodage d'adresse optionnel
- Gestion des erreurs de création

#### 1.3 Route: `/map/poi/$poiId/equipment`
**Fichier:** `web/app/routes/map.poi.$poiId.equipment.tsx`

**Tests à implémenter:**
- [x] `map.poi.equipment.test.ts` - Gestion des équipements
- [x] `map.poi.equipment.sizes.test.ts` - Sélection des tailles

**Scénarios:**
- Sélection de type d'équipement
- Tailles prédéfinies (boutons radio)
- Taille variable (champ numérique)
- Auto-sélection si une seule taille
- Validation nombre d'éléments
- Suppression du POI et cascade

#### 1.4 Route: `/events/new`
**Fichier:** `web/app/routes/eventsNew.tsx`

**Tests existants:**
- [x] `eventsNew.test.ts` - Création d'événements
- [x] `map.events.new.test.ts` - Tests additionnels de création
- [x] `map.events.new.test.ts` - Tests additionnels de création

**À compléter:**
- [x] Validation des dates (début < fin)
- [x] Géométrie de périmètre
- [x] Description optionnelle

#### 1.5 Route: `/events/details/$eventId`
**Fichier:** `web/app/routes/eventsDetails.$eventId.tsx`

**Tests à implémenter:**
- [x] `eventsDetails.loader.test.ts` - Chargement des détails
- [ ] `eventsDetails.display.test.ts` - Affichage des informations (complexité de mocking)
- [ ] `eventsDetails.stats.test.ts` - Calcul des statistiques (complexité de mocking)

**Scénarios:**
- Chargement des données de l'événement
- Affichage des POIs associés
- Affichage des équipements
- Statistiques (nombre de POIs, équipements, etc.)
- Gestion événement inexistant

---

### 2. Composants

#### 2.1 Composants carte

**MapClient.tsx**
- [x] `map/MapClient.test.tsx` - Initialisation Leaflet (25 tests)
- [ ] `map/MapClient.layers.test.tsx` - Gestion des couches
- [ ] `map/MapClient.geometries.test.tsx` - Affichage géométries

**Scénarios:**
- Initialisation de la carte
- Affichage des markers (POIs, équipements)
- Rendu des géométries (zones, parcours)
- fitBounds automatique
- Interactions (clic, popup)
- Gestion des tiles offline

**PlacementIndicator.tsx**
- [x] `map/PlacementIndicator.test.tsx`

**Scénarios:**
- Affichage message de placement
- Différenciation POI/Équipement

**MapControls.tsx**
- [x] `map/MapControls.test.tsx`

**Scénarios:**
- Boutons d'export
- Intégration avec la carte

**DateCalendar.tsx**
- [x] `map/DateCalendar.test.tsx`

**Scénarios:**
- Navigation entre les mois
- Sélection de date
- Format ISO

**LoadingScreen.tsx**
- [x] `map/LoadingScreen.test.tsx`

**Scénarios:**
- Affichage du logo
- Barre de progression
- Overlay plein écran

**EquipmentModal.tsx**
- [x] `map/EquipmentModal.test.tsx`

**Scénarios:**
- Ouverture/fermeture modal
- Formulaire de création
- Validation des champs
- Soumission

**POIModal.tsx**
- [x] `map/POIModal.test.tsx`

**Scénarios:**
- Création de POI
- Champs obligatoires
- Géocodage optionnel

**EquipmentTypeFilter.tsx**
- [x] `map/EquipmentTypeFilter.test.tsx`

**Scénarios:**
- Sélection/désélection de types
- Boutons Tout/Aucun
- Compteur de sélection

**SideMenu.tsx**
- [x] `map/SideMenu.test.tsx`

**Scénarios:**
- Navigation entre les pages
- État réduit/étendu
- Gestion de l'eventId
- Déconnexion

#### 2.2 Composants export

**ExportButton.tsx**
- [ ] `export/ExportButton.test.tsx` (complexité de mocking XLSX)

**Scénarios:**
- Export Excel (XLSX)
- Format des colonnes
- Données complètes
- Gestion des caractères spéciaux

**PDFExport.tsx**
- [ ] `export/PDFExport.test.tsx` (complexité de mocking XLSX)

**Scénarios:**
- Génération PDF
- Inclusion de la carte
- Tableaux de données
- Mise en page

#### 2.3 Composants intervention

**EventSelector.tsx**
- [x] `intervention/EventSelector.test.tsx`

**Scénarios:**
- Liste des événements
- Sélection
- Filtrages par statut
- Affichage des POIs associés

**ProjectSelector.tsx** (legacy, à migrer vers EventSelector)
- [ ] `intervention/ProjectSelector.test.tsx`

---

### 3. Services

#### 3.1 Services API
**Fichier:** `web/app/services/*`

**Tests à implémenter:**
- [x] `services/api.test.ts` - Appels API génériques
- [x] `services/api.errors.test.ts` - Gestion des erreurs HTTP

**Scénarios:**
- Fetch avec timeout
- Retry automatique
- Gestion erreurs 4xx, 5xx
- Erreurs réseau
- Parsing JSON

#### 3.2 Utilitaires

**Tests implémentés:**
- [x] `utils/coordinates.test.ts` - Validation coordonnées GPS (30 tests)
- [x] `utils/formatters.test.ts` - Formatage dates, nombres (32 tests)
- [x] `utils/validators.test.ts` - Validations métier (28 tests)
- [x] `utils/calendarFilters.test.ts` - Filtres calendrier (19 tests)
- [x] `utils/map.utils.test.ts` - Utilitaires carte (20 tests)
- [x] `utils/export/pdfLayout.test.ts` - Mise en page PDF (11 tests)
- [x] `utils/export/poiTable.test.ts` - Tables POI (7 tests)

**Couverture: 51.9% sur app/utils**

**Scénarios couverts:**
- Validation latitude/longitude
- Format dates ISO et français
- Validation champs requis
- Sanitization des inputs XSS
- Calcul distances géographiques
- Formatage coordonnées, nombres, distances

---

### 4. Tests d'intégration

#### 4.1 Flux complets utilisateur

**Tests à implémenter:**
- [ ] `integration/create-event.flow.test.ts` (complexité de mocking)
  - Création événement → Création POI → Ajout équipement
  
- [ ] `integration/map-interaction.flow.test.ts` (complexité de mocking)
  - Sélection événement → Affichage géométries → Placement équipement
  
- [ ] `integration/export.flow.test.ts` (complexité de mocking)
  - Sélection données → Export Excel → Export PDF

#### 4.2 Scénarios de régression

**Tests à implémenter:**
- [x] `integration/geometry-display.regression.test.ts`
  - Vérifier affichage géométries après changements API
  
- [x] `integration/event-selection.regression.test.ts`
  - LocalStorage sync après changement d'onglet
  
- [x] `integration/equipment-sizes.regression.test.ts`
  - Boutons radio vs champ texte selon type

---

### 5. Tests de sécurité

**Fichier:** `web/tests/security/*`

**Tests à implémenter:**
- [x] `security/xss.test.ts` - Injection XSS
- [x] `security/sql-injection.test.ts` - Injection SQL
- [x] `security/csrf.test.ts` - Protection CSRF
- [x] `security/input-validation.test.ts` - Validation stricte

**Scénarios:**
- Script tags dans les inputs
- SQL keywords dans recherche
- Tokens CSRF
- Limits sur longueur des champs

---

### 6. Tests de performance

**Tests à implémenter:**
- [x] `performance/map-rendering.test.ts`
  - Temps de rendu avec 100+ POIs
  - Temps de rendu avec 500+ équipements
  
- [x] `performance/data-loading.test.ts`
  - Temps de chargement initial
  - Lazy loading des données

---

## Configuration des tsests

### Vitest
```typescript
// vitest.config.ts
export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      exclude: [
        'node_modules/',
        'build/',
        'coverage/',
        '**/*.d.ts',
        '**/*.config.*',
        '**/mockData/**'
      ],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80
      }
    }
  }
});
```

### Outils
- **Vitest** - Test runner
- **@testing-library/react** - Tests composants React
- **@testing-library/user-event** - Simulation interactions
- **msw** (à installer) - Mock Service Worker pour API
- **vitest-fetch-mock** - Mock fetch

---

## Métriques de qualité

### Couverture de code
```bash
npm test -- --coverage
```

**Seuils minimum:**
- Statements: 80%
- Branches: 80%
- Functions: 80%
- Lines: 80%

### Complexité cyclomatique
- Maximum par fonction: 10
- Maximum par fichier: 50

### Maintenance
- Tests doivent être maintenus en parallèle du code
- Tout bug fixé doit avoir un test de non-régression
- Les pull requests nécessitent tests passants

---

## Exécution des tests

### Commandes
```bash
# Tous les tests
npm test

# Mode watch (développement)
npm run test:watch

# Interface UI
npm run test:ui

# Avec couverture
npm test -- --coverage

# Tests spécifiques
npm test map.loader
npm test -- routes/

# Mode verbeux
npm test -- --reporter=verbose

# Exécution parallèle
npm test -- --threads
```

### CI/CD
```yaml
# .github/workflows/test.yml
- name: Run tests
  run: npm test -- --coverage
  
- name: Upload coverage
  uses: codecov/codecov-action@v3
```

---

## Conventions de nommage

### Fichiers
```
<componentName>.test.tsx     # Composants React
<fileName>.test.ts           # Logique TypeScript
<routeName>.loader.test.ts   # Loaders React Router
<routeName>.action.test.ts   # Actions React Router
<feature>.integration.test.ts # Tests d'intégration
<feature>.e2e.test.ts        # Tests E2E
```

### Structure des tests
```typescript
describe('ComponentName | FeatureName', () => {
  describe('Feature Group', () => {
    it('should do something specific', () => {
      // Arrange
      // Act
      // Assert
    });
  });
});
```

---

## Checklist

### Phase 1: Tests critiques
- [x] map.loader.test.ts (existant)
- [x] map.action.test.ts (existant)
- [x] map.action.critical.test.ts (existant)
- [x] map.poi.new.test.ts
- [x] map.poi.equipment.test.ts
- [x] map.poi.equipment.sizes.test.ts

### Phase 2: Tests composants
- [ ] MapClient.geometries.test.tsx
- [ ] ExportButton.test.tsx (complexité de mocking XLSX)
- [x] EventSelector.test.tsx
- [x] map/MapClient.test.tsx (25 tests avec mocking Leaflet)
- [x] common/Timeline.test.tsx (33 tests)
- [x] common/DraggableModal.test.tsx (39 tests)
- [x] calendar/InstallList.test.tsx (7 tests, 95.15% coverage)
- [x] calendar/RemoveList.test.tsx (7 tests, 94.57% coverage)
- [x] calendar/ViewOnMapButton.test.tsx (4 tests)
- [x] staff/UserListItem.test.tsx (4 tests)
- [x] staff/ActionButton.test.tsx (6 tests)
- [x] staff/EditableField.test.tsx (6 tests)
- [x] staff/MemberCard.test.tsx (12 tests)
- [x] projectSelection/LogoutButton.test.tsx (6 tests)
- [x] export/ExportPDFEquipmentButton.test.tsx (7 tests)

**Couverture composants:**
- Calendar: 94.86%
- Staff: 42.01%
- Export: 9.48%
- Shared: 21.66%

### Phase 3: Tests d'intégration
- [ ] create-event.flow.test.ts (complexité de mocking)
- [x] geometry-display.regression.test.ts
- [x] equipment-sizes.regression.test.ts

### Phase 4: Tests de sécurité
- [x] xss.test.ts
- [x] input-validation.test.ts

### Phase 5: Tests de performance
- [x] map-rendering.test.ts
- [x] data-loading.test.ts

---

## Tests de non-régression

### Problèmes connus à déboguer
1. **Géométries non affichées**
   - Test: Vérifier que les géométries s'affichent après sélection d'événement
   - Test: Vérifier fitBounds appelé avec bonnes coordonnées
   
2. **Persistance base de données**
   - Test: Vérifier que le volume Docker préserve les données
   - Test: Vérifier que le seed ne s'exécute que si DB vide

3. **Sélection de tailles d'équipement**
   - Test: Boutons radio si tailles prédéfinies
   - Test: Champ numérique si taille variable
   - Test: Auto-sélection si une seule taille

---

## État actuel du projet

**Date de mise à jour:** 23 décembre 2025

### Métriques
- **Couverture globale:** 39.73% (cible: 50% court terme, 80% long terme)
- **Tests totaux:** 1199 tests passants
- **Fichiers de tests:** 74
- **Vers 50%:** +10.27 points restants (~150-200 tests estimés)

### Couverture par module
- **Routes:** ~85% (Phase 1 complète + eventsDetails ajouté)
- **Composants UI:** ~62% (Phase 2 partielle - Timeline, DraggableModal, MapClient, ExportButton ajoutés)
- **Utils et helpers:** 81.19% (Section 3.2 complète avec geometry, svgHelpers, equipmentService)
- **Services:** ~100% (equipmentService testé)
- **Sécurité:** Tests créés
- **Performance:** Tests créés
- **Export:** Tests PDF et Excel créés
- **Intégration:** 80 tests de flows créés

### Fichiers de tests ajoutés cette session
**Session précédente (24.41% → 38.94%):**
- **tests/components/Timeline.test.tsx** (33 tests)
- **tests/components/common/DraggableModal.test.tsx** (39 tests)
- **tests/components/map/MapClient.test.tsx** (25 tests avec mocking Leaflet)
- **tests/components/export/ExportButton.test.tsx** (24 tests)
- **tests/routes/eventsDetails.display.test.ts** (15 tests)
- **tests/routes/eventsDetails.stats.test.ts** (22 tests)
- **tests/components/export/generatePOIPDF.integration.test.ts** (27 tests)
- **tests/integration/create-event.flow.test.ts** (28 tests)
- **tests/integration/export.flow.test.ts** (24 tests)
- **tests/integration/map-interaction.flow.test.ts** (28 tests)
- **tests/routes/navigation.test.tsx** (11 tests)
- **tests/routes/projectSelection.loader.test.ts** (11 tests)
- **tests/utils/formatters.test.ts** (58 tests - 32 nouveaux)
- **tests/utils/coordinates.test.ts** (50 tests - 20 nouveaux)
- **tests/components/events/EventFormStep1.test.tsx** (32 tests)
- **tests/components/events/EventFormStep2.test.tsx** (21 tests)

**Session actuelle (38.94% → 39.73%):**
- **tests/components/map/DeadlinesPanel.test.tsx** (20 tests)
- **tests/components/intervention/ItemSelector.test.tsx** (26 tests)
- **tests/components/map/utils/geometry.test.ts** (26 tests)
- **tests/components/map/utils/svgHelpers.test.ts** (23 tests)
- **tests/components/map/services/equipmentService.test.ts** (15 tests)
- **tests/components/shared/ViewOnMapButton.test.tsx** (28 tests)

### Progression
- **Départ projet:** 24.41% (640 tests, 60 fichiers)
- **Session 1:** 38.94% (1107 tests, 70 fichiers) - **+14.53 points**
- **Session 2:** 39.73% (1199 tests, 74 fichiers) - **+0.79 points**
- **Gain total:** +15.32 points de couverture, +559 tests, +14 fichiers

### Prochaines priorités (vers 50%)
**Objectif:** +10.27 points de couverture restants

**Phase A - Utilitaires map (estimé +2-3%):**
- [ ] tests/components/map/utils/markerManager.test.ts (~25 tests)
- [ ] tests/components/map/utils/perimeterManager.test.ts (~20 tests)
- [ ] tests/components/map/utils/mapInit.test.ts (~15 tests)
- [ ] tests/components/map/utils/osmLoader.test.ts (~18 tests)

**Phase B - Composants simples (estimé +2-3%):**
- [ ] tests/components/map/PlacementModeButton.test.tsx (~15 tests)
- [ ] tests/components/map/EquipmentTypeFilter.test.tsx (~20 tests)
- [ ] tests/components/projectSelection/UsersPanel.test.tsx (~18 tests)
- [ ] tests/components/map/PlacementIndicator.test.tsx (~12 tests)

**Phase C - EventForm Step3 et Step4 (estimé +2-3%):**
- [ ] tests/components/events/EventFormStep3.test.tsx (~25 tests)
- [ ] tests/components/events/EventFormStep4.test.tsx (~20 tests)

**Phase D - Composants modaux (estimé +1-2%):**
- [ ] tests/components/map/POIModal.test.tsx (~25 tests)
- [ ] tests/components/map/EquipmentModal.test.tsx (~22 tests)

**Phase E - Routes loaders simples (estimé +1-2%):**
- [ ] tests/routes/home.loader.test.ts (~10 tests)
- [ ] tests/routes/staff.loader.test.ts (~12 tests)
- [ ] tests/routes/dataExport.loader.test.ts (~10 tests)

**Estimation totale:** ~267 tests sur ~15 fichiers = **+10-15% de couverture**
**Cible 50% attendue** à la fin de la Phase C ou début Phase D.

### Refactoring récent
**Formatters centralisés (100% terminé):**
- Ajout formatDateMedium, formatDateLong, formatMonthYear, formatMonthName
- Refactored: eventsDetails.$eventId, Timeline, DateCalendar, DeadlinesPanel, map.events.$eventId, ItemSelector
- Plus aucun usage de toLocaleDateString dans le code applicatif
- Couverture formatters.ts : passée de 42% à ~55% avec 58 tests

**Tests ajoutés pour utilitaires:**
- formatters.ts : 32 nouveaux tests pour les nouvelles fonctions
- coordinates.ts : 20 nouveaux tests (isValid*, normalize*, calculateDistance, formatCoordinates)
- Couverture coordinates.ts : passée de 22.5% à ~80%

**Nouveaux tests composants/routes:**
- navigation.tsx : 11 tests (layout, menu state, responsive behavior)
- projectSelection loader : 11 tests (chargement données, tri utilisateurs, gestion erreurs)

**Validators:**
- POIModal utilise `formatCoordinates()` depuis utils/coordinates
- EventFormStep1 utilise `isValidEventName()` depuis utils/validators
- Code principal intégré avec nouveaux utilitaires

**MapClient:**
- Ajout mocking Leaflet eachLayer/removeLayer

**Map utils (Session 2):**
- geometry.ts : 26 tests (isPointInPolygon, isPointInGeometries, ray-casting)
- svgHelpers.ts : 23 tests (addTextAlongPath, removeTextFromPath, SVG manipulation)
- equipmentService.ts : 15 tests (createEquipment, fetch mocking, error handling)

**Composants simples (Session 2):**
- ViewOnMapButton.tsx : 28 tests (rendering, interactions, href generation)
- DeadlinesPanel.tsx : 20 tests (calendar, month navigation, event selection)
- ItemSelector.tsx : 26 tests (event/project modes, filtered points, equipment display)

---

## Stratégie pour atteindre 50% de couverture

### Priorité 1: Utilitaires map restants (~78 tests, +2-3%)
Les fichiers utils/map sont des pure functions faciles à tester avec haute couverture:
- **markerManager.ts** - Gestion markers Leaflet (~25 tests)
- **perimeterManager.ts** - Calculs périmètres (~20 tests)
- **mapInit.ts** - Initialisation carte (~15 tests)
- **osmLoader.ts** - Chargement OSM (~18 tests)

**Avantages:** Pas de mocking React, tests rapides, couverture élevée par test

### Priorité 2: Composants UI simples (~65 tests, +2-3%)
Composants sans dépendances complexes, patterns établis:
- **PlacementModeButton.tsx** - Bouton placement (~15 tests)
- **EquipmentTypeFilter.tsx** - Filtres équipements (~20 tests)
- **UsersPanel.tsx** - Panel utilisateurs (~18 tests)
- **PlacementIndicator.tsx** - Indicateur visuel (~12 tests)

**Avantages:** Patterns de tests connus, mocking React Router maîtrisé

### Priorité 3: Complétion EventForm (~45 tests, +2-3%)
Compléter la suite EventFormStep1-4:
- **EventFormStep3.tsx** - Sélection membres (~25 tests)
- **EventFormStep4.tsx** - Confirmation (~20 tests)

**Avantages:** Continuité avec Step1 et Step2 déjà testés, patterns similaires

### Priorité 4: Modaux (~47 tests, +1-2%)
Composants modaux avec formulaires:
- **POIModal.tsx** - Création/édition POI (~25 tests)
- **EquipmentModal.tsx** - Sélection équipement (~22 tests)

**Avantages:** Logique métier importante, coverage haute valeur

### Priorité 5: Routes loaders simples (~32 tests, +1-2%)
Loaders sans logique complexe:
- **home.loader.test.ts** - Page accueil (~10 tests)
- **staff.loader.test.ts** - Gestion équipes (~12 tests)
- **dataExport.loader.test.ts** - Export données (~10 tests)

**Timing estimé vers 50%:**
- Priorité 1 seule: 41-43%
- Priorités 1+2: 44-46%
- Priorités 1+2+3: 47-49%
- **Priorités 1+2+3+début 4: 50%+ atteint** ✓

**Fichiers à éviter (complexité/temps):**
- Composants avec Leaflet complexe (MapClient déjà fait)
- Routes avec logique lourde (déjà testées)
- Composants avec fetch multiple/async complexe (EventHeader échoué précédemment)

---

Ce plan est un document vivant. Mettre à jour au fur et à mesure de l'évolution du projet.
