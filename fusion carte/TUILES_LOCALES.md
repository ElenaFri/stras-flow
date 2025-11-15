# Man: Sauvegarder les tuiles Leaflet localement

## Étape 1 : Télécharger les tuiles

1. **Lancer le script de téléchargement :**

   ```bash
   cd scripts
   node download-tiles.js
   ```

2. **Structure créée :**

   ```
   web/public/tiles/
   ├── 12/
   │   ├── 2047/
   │   │   └── 1402.png
   │   └── 2048/
   ├── 13/
   ├── 14/
   ├── 15/
   ├── 16/
   ├── 17/
   └── 18/
   ```

## 🔧 Étape 2 : Modifier votre carte

Remplacez dans votre `map.tsx` la section de création des tuiles par :

```typescript
// Version avec tuiles locales
L.tileLayer("/tiles/{z}/{x}/{y}.png", {
    attribution: 'Tuiles OSM locales - Robertsau',
    maxZoom: 18,
    minZoom: 12,
    bounds: [
        [48.6000, 7.7700], // Sud-Ouest  
        [48.6200, 7.8000]  // Nord-Est
    ]
}).addTo(map);
```

## Étape 3 : Version hybride (recommandée)

J'ai créé une version qui permet de basculer entre :

- **Fond vide** + données OSM (mode actuel)
- **Tuiles locales** + données OSM (mode enrichi)

Copiez le fichier `scripts/map-with-local-tiles.tsx` vers `app/routes/map.tsx`


## Alternatives rapides

### A. Téléchargement manuel

Vous pouvez télécharger manuellement quelques tuiles :

```
https://a.tile.openstreetmap.org/15/16895/11217.png
```

### B. Utiliser d'autres sources

- **MBTiles** : Format compact pour tuiles hors-ligne
- **GeoTIFF** : Images géoréférencées
- **Données vectorielles** : Plus léger, stylisation flexible

### C. Serveur local de tuiles

```bash
# Avec TileServer GL
npm install -g tileserver-gl
tileserver-gl --file strasbourg.mbtiles
```
