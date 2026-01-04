#!/usr/bin/env python3
"""
Script pour télécharger les tuiles OpenStreetMap pour l'Eurométropole de Strasbourg
"""

import os
import math
import time
import urllib.request
from pathlib import Path

# Coordonnées de l'Eurométropole de Strasbourg
# Optimisé pour couvrir les 33 communes de l'Eurométropole
# Nord: Vendenheim/La Wantzenau (~48.66°N)
# Sud: Blaesheim/Geispolsheim (~48.50°N) 
# Ouest: Holtzheim/Wolfisheim (~7.58°E)
# Est: Strasbourg centre-est (~7.80°E, sans Kehl qui est en Allemagne)
BOUNDS = {
    'north': 48.66,
    'south': 48.50,
    'east': 7.80,
    'west': 7.58
}

# Niveaux de zoom à télécharger (15-20 pour avoir du détail)
ZOOM_LEVELS = range(15, 21)

# Dossier de destination
TILES_DIR = Path(__file__).parent.parent / 'web' / 'public' / 'tiles'

# URL du serveur de tuiles CartoDB Positron (style minimaliste)
TILE_SERVER = 'https://a.basemaps.cartocdn.com/light_all'

# Délai entre les requêtes
DELAY = 0.02  # 20ms entre chaque tuile


def deg2num(lat_deg, lon_deg, zoom):
    """Convertir coordonnées géographiques en numéro de tuile"""
    lat_rad = math.radians(lat_deg)
    n = 2.0 ** zoom
    xtile = int((lon_deg + 180.0) / 360.0 * n)
    ytile = int((1.0 - math.log(math.tan(lat_rad) + (1.0 / math.cos(lat_rad))) / math.pi) / 2.0 * n)
    return (xtile, ytile)


def download_tile(zoom, x, y, output_dir):
    """Télécharger une tuile unique"""
    url = f'{TILE_SERVER}/{zoom}/{x}/{y}.png'
    output_file = output_dir / f'{y}.png'
    
    # Éviter de re-télécharger si le fichier existe déjà
    if output_file.exists():
        return True
    
    try:
        headers = {'User-Agent': 'StrasFlow/1.0 (Event Planning App)'}
        req = urllib.request.Request(url, headers=headers)
        
        with urllib.request.urlopen(req, timeout=10) as response:
            if response.status == 200:
                output_dir.mkdir(parents=True, exist_ok=True)
                with open(output_file, 'wb') as f:
                    f.write(response.read())
                return True
            else:
                print(f"Erreur {response.status} pour {url}")
                return False
    except Exception as e:
        print(f"Erreur lors du téléchargement de {url}: {e}")
        return False


def main():
    print("📥 Téléchargement des tuiles OSM pour l'Eurométropole de Strasbourg")
    print(f"Zone: {BOUNDS['west']}°E à {BOUNDS['east']}°E, {BOUNDS['south']}°N à {BOUNDS['north']}°N")
    print(f"Niveaux de zoom: {min(ZOOM_LEVELS)} à {max(ZOOM_LEVELS)}")
    print()
    
    total_tiles = 0
    downloaded_tiles = 0
    skipped_tiles = 0
    
    for zoom in ZOOM_LEVELS:
        # Calculer les tuiles nécessaires pour ce niveau de zoom
        # Note: en Mercator, Y augmente vers le sud (coordonnées inversées)
        x1, y1 = deg2num(BOUNDS['north'], BOUNDS['west'], zoom)
        x2, y2 = deg2num(BOUNDS['south'], BOUNDS['east'], zoom)
        
        x_min = min(x1, x2)
        x_max = max(x1, x2)
        y_min = min(y1, y2)
        y_max = max(y1, y2)
        
        zoom_tiles = (x_max - x_min + 1) * (y_max - y_min + 1)
        total_tiles += zoom_tiles
        
        print(f"Zoom {zoom}: {zoom_tiles} tuiles (X: {x_min}-{x_max}, Y: {y_min}-{y_max})")
        
        zoom_dir = TILES_DIR / str(zoom)
        
        for x in range(x_min, x_max + 1):
            x_dir = zoom_dir / str(x)
            
            for y in range(y_min, y_max + 1):
                output_file = x_dir / f'{y}.png'
                
                if output_file.exists():
                    skipped_tiles += 1
                else:
                    if download_tile(zoom, x, y, x_dir):
                        downloaded_tiles += 1
                        print(f"  ✓ {zoom}/{x}/{y}.png")
                    time.sleep(DELAY)
        
        print(f"  Zoom {zoom} terminé: {downloaded_tiles} téléchargées, {skipped_tiles} déjà présentes")
        print()
    
    print(f"✅ Téléchargement terminé!")
    print(f"Total: {total_tiles} tuiles ({downloaded_tiles} téléchargées, {skipped_tiles} déjà présentes)")
    print(f"Dossier: {TILES_DIR}")


if __name__ == '__main__':
    main()
