# Placement d'équipement

## Description

Cette fonctionnalité permet aux utilisateurs de placer des équipements de logistique directement sur la carte en cliquant sur les emplacements désirés.

## Utilisation

### Placer un équipement

1. Cliquer sur n'importe quel endroit de la carte
2. Une fenêtre modale s'ouvre automatiquement
3. Remplissez les informations :
   - Nom du lieu : Description de l'emplacement (ex: "Intersection Place Kléber")
   - Type d'équipement : Choisir dans la liste déroulante
   - Quantité : Nombre d'éléments à placer

### Types d'équipements disponibles

- Glissière béton armé (GBA)
- Bloc de béton
- Barrière Héras
- Obstacle
- Engin de blocage

### Actions disponibles

- Placer l'équipement : Confirme et place l'équipement sur la carte
- Annuler : Ferme le modal sans rien sauvegarder

## Fonctionnalités

### Marqueurs sur la carte

- Chaque équipement placé apparaît comme un marqueur orange sur la carte
- Le nombre affiché sur le marqueur correspond à la quantité
- Cliquer sur un marqueur pour voir les détails (popup avec informations complètes)

### Sauvegarde des données

- Les équipements sont automatiquement sauvegardés dans :
  1. Fichier JSON : `/outputs/equipments.json` (principal)
  2. LocalStorage : Sauvegarde de secours locale

### Structure des données sauvegardées

```json
[
  {
    "id": "1700123456789",
    "name": "Intersection Place Kléber",
    "type": "barriere_heras",
    "quantity": 5,
    "coordinates": [7.7445, 48.5834],
    "timestamp": "2025-11-16T01:15:30.123Z"
  }
]
```

## Fichiers créés

- `/outputs/equipments.json` : Fichier principal de sauvegarde des équipements
- LocalStorage "strasflow-equipments" : Sauvegarde locale de secours

## Persistance

- Les équipements restent affichés même après rechargement de la page
- Sauvegarde automatique sans intervention utilisateur
- Système de fallback en cas d'échec de l'API
