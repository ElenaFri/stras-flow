# Stras-Flow - Configuration de la Base de Données

## Modifications effectuées

### 1. Renommage du dossier

- Le dossier `backend/` a été renommé en `api/`

### 2. Base de données

- Base de données SQLite configurée avec Prisma
- Fichier de configuration : `api/.env`
- Base de données : `api/dev.db`

### 3. Schéma de la base de données

Le schéma Prisma définit les modèles suivants :

- **User** : Utilisateurs administrateurs
- **EquipmentType** : Types d'équipements (Glissières béton armé, Blocs de béton, etc.)
- **PointOfInterest** : Points d'intérêt sur la carte
- **PlacedEquipment** : Équipements placés sur la carte

### 4. API Backend

L'API est accessible sur `http://localhost:4000/api` et propose les endpoints suivants :

#### Équipements placés

- `GET /api/placed-equipments` - Liste tous les équipements placés
- `POST /api/placed-equipments` - Créer un nouvel équipement placé
  - Body : `{ typeName: string, quantity: number, lat: number, lon: number, poiId?: number }`
- `PUT /api/placed-equipments/:id` - Mettre à jour un équipement
- `DELETE /api/placed-equipments/:id` - Supprimer un équipement

#### Types d'équipements

- `GET /api/equipment-types` - Liste tous les types d'équipements
- `POST /api/equipment-types` - Créer un nouveau type
- `PUT /api/equipment-types/:id` - Mettre à jour un type
- `DELETE /api/equipment-types/:id` - Supprimer un type

#### Points d'intérêt

- `GET /api/points-of-interest` - Liste tous les POI
- `POST /api/points-of-interest` - Créer un nouveau POI
- `PUT /api/points-of-interest/:id` - Mettre à jour un POI
- `DELETE /api/points-of-interest/:id` - Supprimer un POI

### 5. Frontend

Le frontend (`web/`) a été modifié pour :

- Utiliser l'API backend au lieu du stockage JSON
- Charger les équipements depuis la base de données au démarrage
- Sauvegarder les nouveaux équipements dans la base de données

## Installation et démarrage

### Développement local

1. **Backend (API)**

```bash
cd api
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```

2. **Frontend (Web)**

```bash
cd web
npm install
npm run dev
```

### Avec Docker

```bash
# Construire et lancer les services
docker-compose up --build

# Accéder à l'application
# Frontend : http://localhost:3000
# API : http://localhost:4000
```

## Commandes Prisma utiles

```bash
# Générer le client Prisma
npx prisma generate

# Créer une nouvelle migration
npx prisma migrate dev --name nom_de_la_migration

# Appliquer les migrations
npx prisma migrate deploy

# Remplir la base de données avec des données de test
npm run prisma:seed

# Ouvrir Prisma Studio (interface graphique)
npx prisma studio
```

## Variables d'environnement

### API (`api/.env`)

```
DATABASE_URL="file:./dev.db"
JWT_SECRET="your-secret-key-change-this-in-production"
```

### Web

L'URL de l'API est configurée dans le code :

- Développement : `http://localhost:4000/api`
- Production (Docker) : `http://stras-flow-api:4000/api`

## Structure de la base de données

### EquipmentType (Types d'équipements)

- Glissières béton armé
- Blocs de béton
- Barrières Vauban
- Barrières Héras
- Obstacles
- Engins de blocage

### PlacedEquipment (Équipements placés)

Chaque équipement placé contient :

- Type d'équipement (référence à EquipmentType)
- Quantité
- Coordonnées GPS (latitude, longitude)
- Point d'intérêt associé (optionnel)
- Date de création

## Migration des données existantes

Si vous avez des données dans `outputs/equipments.json`, vous pouvez créer un script de migration pour les importer dans la base de données. Contactez l'équipe de développement pour plus d'informations.
