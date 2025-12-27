#!/usr/bin/env python3
"""
Script pour nettoyer les tuiles OSM hors de la zone de l'Eurométropole de Strasbourg.
Conserve uniquement les tuiles dans la bounding box de l'Eurométropole pour les zooms 14-19.
"""

import os
import math
import shutil
from pathlib import Path

# Bounding box de l'Eurométropole de Strasbourg (approx.)
# Ces coordonnées couvrent largement l'Eurométropole
BBOX = {
    'lat_min': 48.45,  # Sud
    'lat_max': 48.75,  # Nord
    'lon_min': 7.55,   # Ouest
    'lon_max': 7.95,   # Est
}

def lon_to_tile_x(lon, zoom):
    """Convertit longitude en numéro de tuile X pour un zoom donné"""
    n = 2.0 ** zoom
    return int((lon + 180.0) / 360.0 * n)

def lat_to_tile_y(lat, zoom):
    """Convertit latitude en numéro de tuile Y pour un zoom donné"""
    lat_rad = math.radians(lat)
    n = 2.0 ** zoom
    return int((1.0 - math.asinh(math.tan(lat_rad)) / math.pi) / 2.0 * n)

def get_tile_bounds(zoom):
    """Retourne les bornes (x_min, x_max, y_min, y_max) pour un zoom donné"""
    x_min = lon_to_tile_x(BBOX['lon_min'], zoom)
    x_max = lon_to_tile_x(BBOX['lon_max'], zoom)
    y_min = lat_to_tile_y(BBOX['lat_max'], zoom)  # lat_max donne y_min
    y_max = lat_to_tile_y(BBOX['lat_min'], zoom)  # lat_min donne y_max
    
    return {
        'x_min': x_min,
        'x_max': x_max,
        'y_min': y_min,
        'y_max': y_max,
    }

def clean_tiles(tiles_dir, dry_run=False):
    """Nettoie les tuiles hors de la bounding box"""
    tiles_path = Path(tiles_dir)
    
    if not tiles_path.exists():
        print(f"❌ Le dossier {tiles_dir} n'existe pas")
        return
    
    total_deleted = 0
    total_kept = 0
    total_size_deleted = 0
    
    # Pour chaque niveau de zoom (14 à 19)
    for zoom in range(14, 20):
        zoom_path = tiles_path / str(zoom)
        
        if not zoom_path.exists():
            print(f"⚠️  Zoom {zoom} non trouvé")
            continue
        
        bounds = get_tile_bounds(zoom)
        print(f"\n📍 Zoom {zoom}: x=[{bounds['x_min']}-{bounds['x_max']}], y=[{bounds['y_min']}-{bounds['y_max']}]")
        
        zoom_deleted = 0
        zoom_kept = 0
        
        # Parcourir tous les dossiers X
        for x_dir in zoom_path.iterdir():
            if not x_dir.is_dir():
                continue
            
            try:
                x = int(x_dir.name)
            except ValueError:
                continue
            
            # Si le dossier X est complètement hors de la zone, le supprimer entièrement
            if x < bounds['x_min'] or x > bounds['x_max']:
                size = sum(f.stat().st_size for f in x_dir.rglob('*') if f.is_file())
                total_size_deleted += size
                
                if dry_run:
                    file_count = len(list(x_dir.rglob('*.png')))
                    print(f"  🗑️  [DRY-RUN] Suppression dossier X={x} ({file_count} fichiers, {size/1024/1024:.1f} MB)")
                else:
                    file_count = len(list(x_dir.rglob('*.png')))
                    shutil.rmtree(x_dir)
                    print(f"  🗑️  Supprimé dossier X={x} ({file_count} fichiers, {size/1024/1024:.1f} MB)")
                
                zoom_deleted += file_count
                continue
            
            # Sinon, vérifier chaque tuile Y individuellement
            for tile_file in x_dir.glob('*.png'):
                try:
                    y = int(tile_file.stem)
                except ValueError:
                    continue
                
                # Vérifier si la tuile est dans la bounding box
                if y < bounds['y_min'] or y > bounds['y_max']:
                    size = tile_file.stat().st_size
                    total_size_deleted += size
                    
                    if dry_run:
                        # print(f"  🗑️  [DRY-RUN] Suppression tuile {zoom}/{x}/{y}.png")
                        pass
                    else:
                        tile_file.unlink()
                        # print(f"  🗑️  Supprimé tuile {zoom}/{x}/{y}.png")
                    
                    zoom_deleted += 1
                else:
                    zoom_kept += 1
            
            # Supprimer les dossiers X vides
            if not dry_run and x_dir.exists():
                try:
                    remaining = list(x_dir.glob('*.png'))
                    if not remaining:
                        x_dir.rmdir()
                except:
                    pass
        
        total_deleted += zoom_deleted
        total_kept += zoom_kept
        print(f"  ✅ Conservé: {zoom_kept:,} tuiles")
        print(f"  🗑️  Supprimé: {zoom_deleted:,} tuiles")
    
    print(f"\n{'='*60}")
    print(f"📊 Résumé:")
    print(f"  ✅ Tuiles conservées: {total_kept:,}")
    print(f"  🗑️  Tuiles supprimées: {total_deleted:,}")
    print(f"  💾 Espace libéré: {total_size_deleted/1024/1024/1024:.2f} GB")
    print(f"{'='*60}")

if __name__ == "__main__":
    import sys
    
    # Dossier des tuiles
    tiles_dir = "web/public/tiles"
    
    # Mode dry-run par défaut
    dry_run = "--apply" not in sys.argv
    
    if dry_run:
        print("🔍 MODE DRY-RUN (aperçu seulement)")
        print("   Pour appliquer les suppressions, exécutez: python3 clean-tiles.py --apply")
    else:
        print("⚠️  MODE APPLICATION - Les tuiles vont être supprimées !")
        response = input("Continuer ? (oui/non): ")
        if response.lower() not in ['oui', 'yes', 'y', 'o']:
            print("❌ Annulé")
            sys.exit(0)
    
    print(f"\n📂 Nettoyage des tuiles dans: {tiles_dir}")
    print(f"🗺️  Bounding box Eurométropole:")
    print(f"   Latitude: {BBOX['lat_min']} à {BBOX['lat_max']}")
    print(f"   Longitude: {BBOX['lon_min']} à {BBOX['lon_max']}")
    
    clean_tiles(tiles_dir, dry_run=dry_run)
