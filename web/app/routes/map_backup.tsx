import { useEffect, useRef, useState } from "react";
import type { FeatureCollection, Geometry, GeoJsonProperties } from "geojson";
import osmtogeojson from "osmtogeojson";

export default function MapView() {
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);

    if (!isClient) {
        return (
            <div style={{ height: "100vh", width: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                Chargement de la carte...
            </div>
        );
    }

    return <MapClientSide />;
}

function MapClientSide() {
    const mapRef = useRef<HTMLDivElement>(null);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [mapInstance, setMapInstance] = useState<any>(null);
    const [loadedTiles, setLoadedTiles] = useState<Set<string>>(new Set());
    const [layerGroup, setLayerGroup] = useState<any>(null);

    // Configuration des tuiles (diviser la carte en grille 4x4)
    const TILE_SIZE = 0.01; // Taille d'une tuile en degrés (environ 1km)
    const CENTER_LAT = 48.6120;
    const CENTER_LON = 7.7885;
    const GRID_SIZE = 4; // Grille 4x4 tuiles

    // Cache pour les données géojson par tuile
    const tileCache = useRef<Map<string, any>>(new Map());

    useEffect(() => {
        async function initMap() {
            try {
                // Importer dynamiquement Leaflet
                const L = await import("leaflet");
                await import("leaflet/dist/leaflet.css");

                // Créer la carte
                const map = L.map(mapRef.current!).setView([CENTER_LAT, CENTER_LON], 15);

                // Ajouter un simple rectangle de couleur grise comme fond
                const canvas = document.createElement('canvas');
                canvas.width = canvas.height = 1;
                const ctx = canvas.getContext('2d')!;
                ctx.fillStyle = '#f0f0f0';
                ctx.fillRect(0, 0, 1, 1);

                L.tileLayer(canvas.toDataURL(), {
                    minZoom: 0,
                    maxZoom: 28,
                    tms: false
                }).addTo(map);

                // Créer un groupe de couches pour les données OSM
                const lg = L.layerGroup().addTo(map);
                setLayerGroup(lg);

                // Charger les tuiles initiales (tuiles centrales)
                await loadVisibleTiles(map, lg);

                // Écouter les événements de déplacement pour charger de nouvelles tuiles
                map.on('moveend', () => loadVisibleTiles(map, lg));
                map.on('zoomend', () => loadVisibleTiles(map, lg));

                setMapInstance(map);
                setLoading(false);
            } catch (err) {
                console.error("Erreur lors du chargement de la carte:", err);
                setLoading(false);
            }
        }

        initMap();
    }, []);

    // Fonction pour calculer quelles tuiles sont visibles
    const getVisibleTileKeys = (map: any): string[] => {
        const bounds = map.getBounds();
        const zoom = map.getZoom();

        // Pour des zooms élevés, charger plus de tuiles
        const tilesPerSide = zoom > 16 ? GRID_SIZE * 2 : GRID_SIZE;
        const tileSize = TILE_SIZE / (zoom > 16 ? 2 : 1);

        const southWest = bounds.getSouthWest();
        const northEast = bounds.getNorthEast();

        const startX = Math.floor((southWest.lng - (CENTER_LON - tilesPerSide * tileSize / 2)) / tileSize);
        const endX = Math.ceil((northEast.lng - (CENTER_LON - tilesPerSide * tileSize / 2)) / tileSize);
        const startY = Math.floor((southWest.lat - (CENTER_LAT - tilesPerSide * tileSize / 2)) / tileSize);
        const endY = Math.ceil((northEast.lat - (CENTER_LAT - tilesPerSide * tileSize / 2)) / tileSize);

        const tileKeys: string[] = [];
        for (let x = Math.max(0, startX); x <= Math.min(tilesPerSide - 1, endX); x++) {
            for (let y = Math.max(0, startY); y <= Math.min(tilesPerSide - 1, endY); y++) {
                tileKeys.push(`${x}_${y}_${zoom > 16 ? 'high' : 'low'}`);
            }
        }

        return tileKeys;
    };

    // Fonction pour charger les tuiles visibles
    const loadVisibleTiles = async (map: any, lg: any) => {
        const visibleTiles = getVisibleTileKeys(map);
        const newTiles = visibleTiles.filter(tile => !loadedTiles.has(tile));

        if (newTiles.length === 0) return;

        try {
            // Charger les nouvelles tuiles
            for (const tileKey of newTiles) {
                await loadTile(tileKey, lg);
            }

            setLoadedTiles(prev => new Set([...prev, ...newTiles]));

        } catch (err) {
            console.warn("Erreur lors du chargement des tuiles:", err);
        }
    };

    // Fonction pour charger une tuile spécifique
    const loadTile = async (tileKey: string, lg: any) => {
        // Vérifier le cache d'abord
        if (tileCache.current.has(tileKey)) {
            const cachedData = tileCache.current.get(tileKey);
            addGeoJsonToMap(cachedData, lg);
            return;
        }

        try {
            // Pour cette démo, on va charger le fichier complet et le filtrer
            // Dans un vrai projet, vous devriez pré-découper les données en tuiles
            const response = await fetch('./map.osm');
            const text = await response.text();
            const xml = new DOMParser().parseFromString(text, "text/xml");
            const geojson = osmtogeojson(xml) as FeatureCollection<Geometry, GeoJsonProperties>;

            // Filtrer les features par zone géographique de la tuile
            const filteredFeatures = filterFeaturesByTile(geojson.features, tileKey);

            const tileGeojson = {
                type: "FeatureCollection",
                features: filteredFeatures
            };

            // Mettre en cache
            tileCache.current.set(tileKey, tileGeojson);

            // Ajouter à la carte
            addGeoJsonToMap(tileGeojson, lg);

        } catch (err) {
            console.warn(`Impossible de charger la tuile ${tileKey}:`, err);
        }
    };

    // Filtrer les features par zone de tuile
    const filterFeaturesByTile = (features: any[], tileKey: string): any[] => {
        const [x, y, detail] = tileKey.split('_');
        const tileSize = detail === 'high' ? TILE_SIZE / 2 : TILE_SIZE;
        const tilesPerSide = detail === 'high' ? GRID_SIZE * 2 : GRID_SIZE;

        const minLat = CENTER_LAT - tilesPerSide * tileSize / 2 + parseInt(y) * tileSize;
        const maxLat = minLat + tileSize;
        const minLon = CENTER_LON - tilesPerSide * tileSize / 2 + parseInt(x) * tileSize;
        const maxLon = minLon + tileSize;

        return features.filter(feature => {
            const coords = extractCoordinates(feature.geometry);
            return coords.some(([lon, lat]) =>
                lat >= minLat && lat <= maxLat &&
                lon >= minLon && lon <= maxLon
            );
        });
    };

    // Ajouter un GeoJSON à la carte avec optimisation
    const addGeoJsonToMap = (geojson: any, lg: any) => {
        import("leaflet").then(L => {
            // Limiter le nombre d'éléments affichés selon le zoom
            const maxFeatures = mapInstance?.getZoom() > 16 ? 1000 : 500;
            const features = geojson.features.slice(0, maxFeatures);

            console.log(`Affichage de ${features.length} features pour cette tuile`);

            // Afficher TOUTES les features en une seule couche (avec ajustements pour les remplissages et debug)
            L.geoJSON(mergedGeojson, {
                // STYLE FOR LINES + POLYGONS
                style: (feature: any) => {
                    const tags = feature.properties.tags || {};

                    // Buildings (polygons)
                    if (tags.building) {
                        return {
                            color: "#6b0e00",
                            weight: 1,
                            fillColor: "#cc4444",
                            fillOpacity: 0.6,
                            fillRule: "nonzero"
                        } as any;
                    }

                    // Roads (ways) - keep as lines (we'll rely on geometry type)
                    if (tags.highway) {
                        return {
                            color: "#424242",
                            weight: 2,
                            fillOpacity: 0,
                            fillRule: "nonzero"
                        } as any;
                    }

                    // Landuse areas (parks, grass, etc)
                    if (tags.landuse) {
                        return {
                            color: "#33aa33",
                            fillColor: "#66dd66",
                            fillOpacity: 0.45,
                            fillRule: "nonzero"
                        } as any;
                    }

                    // Default for untagged polygons: make them faint so they don't obscure landuse/roads
                    const geomType = feature.geometry?.type;
                    if (geomType === "Polygon" || geomType === "MultiPolygon") {
                        return {
                            color: "#bbbbbb",
                            weight: 1,
                            fillOpacity: 0.05,
                            fillRule: "nonzero"
                        } as any;
                    }

                    // Default for lines/other geometries
                    return {
                        color: "#888",
                        fillOpacity: 0,
                        weight: 1
                    } as any;
                },
                // STYLE FOR POINTS (NODES)
                pointToLayer: (feature: any, latlng: any) => {
                    const tags = feature.properties?.tags || {};
                    // Bus stops and other important point features
                    // if (tags["gtfs:stop_id"] || tags.highway === "bus_stop") {
                    //     return L.circleMarker(latlng, {
                    //         radius: 6,
                    //         fillColor: "orange",
                    //         color: "black",
                    //         weight: 1,
                    //         fillOpacity: 1
                    //     });
                    // }

                    // // Default small grey point
                    // return L.circleMarker(latlng, {
                    //     radius: 3,
                    //     fillColor: "#666",
                    //     color: "#222",
                    //     weight: 0.5,
                    //     fillOpacity: 0.9
                    // });
                },
                // Afficher les labels (noms des rues, bâtiments, etc) + interactions pour debug
                onEachFeature: (feature: any, layer: any) => {
                    const tags = feature.properties.tags || {};
                    let popupContent = "";

                    // Nom de la rue
                    if (tags.name) {
                        popupContent += `<strong>${tags.name}</strong><br>`;
                    }

                    // Type de route
                    if (tags.highway) {
                        popupContent += `Route: ${tags.highway}<br>`;
                    }

                    // Type de bâtiment
                    if (tags.building) {
                        popupContent += `Bâtiment: ${tags.building}<br>`;
                    }

                    // Utilisation du terrain
                    if (tags.landuse) {
                        popupContent += `Terrain: ${tags.landuse}<br>`;
                    }


                    // Ajouter un popup au clic
                    if (popupContent) {
                        layer.bindPopup(popupContent);
                    }

                    // Bring landuse polygons to the back so roads and buildings remain visible
                    try {
                        const geomType = feature.geometry?.type;
                        if (tags.landuse && layer.setStyle) {
                            layer.setStyle({ fillOpacity: 0.45 });
                            layer.bringToBack && layer.bringToBack();
                        } else if ((geomType === "Polygon" || geomType === "MultiPolygon") && Object.keys(tags).length === 0) {
                            // Untagged polygons: make faint and send to back
                            layer.setStyle && layer.setStyle({ fillOpacity: 0.05, color: "#bbbbbb" });
                            layer.bringToBack && layer.bringToBack();
                        }
                    } catch (e) {
                        // Some layers may not support bringToBack in all contexts; ignore errors
                    }

                    // Highlight au survol
                    layer.on && layer.on("mouseover", () => {
                        try { layer.setStyle && layer.setStyle({ weight: 3 }); } catch (e) { }
                    });
                    layer.on && layer.on("mouseout", () => {
                        try { layer.setStyle && layer.setStyle({ weight: 1 }); } catch (e) { }
                    });

                    // Log pour debug en cas de zones étranges
                    layer.on && layer.on("click", () => {
                        console.log("feature clicked:", feature.properties);
                    });
                }

            } as any).addTo(map);

            // Adapter la vue aux éléments fusionnés (calculer bounds depuis allFeatures)
            if (allFeatures.length > 0) {
                let minLat = 90, maxLat = -90, minLon = 180, maxLon = -180;
                allFeatures.forEach((feature: any) => {
                    const coords = extractCoordinates(feature.geometry);
                    coords.forEach(([lon, lat]: any[]) => {
                        minLat = Math.min(minLat, lat);
                        maxLat = Math.max(maxLat, lat);
                        minLon = Math.min(minLon, lon);
                        maxLon = Math.max(maxLon, lon);
                    });
                });

                if (minLat < 90) {
                    const bounds = L.latLngBounds([[minLat, minLon], [maxLat, maxLon]]);
                    map.fitBounds(bounds);
                }
            }

            // Sauvegarder l'instance de la carte
            setMapInstance(map);

            setLoading(false);
        } catch (err) {
            console.error("Erreur lors du chargement de la carte:", err);
            setLoading(false);
        }
    }

    initMap();
}, []);

// Fonction de recherche
const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim() || !mapInstance) return;

    try {
        // Recherche simple avec Nominatim (OpenStreetMap)
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchTerm + ', Strasbourg')}&limit=1`);
        const data = await response.json();

        if (data && data.length > 0) {
            const result = data[0];
            const lat = parseFloat(result.lat);
            const lon = parseFloat(result.lon);

            // Centrer la carte sur le résultat
            mapInstance.setView([lat, lon], 16);

            // Ajouter un marqueur temporaire
            const L = await import("leaflet");
            L.marker([lat, lon])
                .addTo(mapInstance)
                .bindPopup(`📍 ${result.display_name}`)
                .openPopup();
        } else {
            alert("Aucun résultat trouvé pour cette recherche");
        }
    } catch (error) {
        console.error("Erreur lors de la recherche:", error);
        alert("Erreur lors de la recherche");
    }
};

function extractCoordinates(geometry: Geometry): Array<[number, number]> {
    const coords: Array<[number, number]> = [];

    if (geometry.type === "Point") {
        coords.push([geometry.coordinates[0], geometry.coordinates[1]]);
    } else if (geometry.type === "LineString") {
        coords.push(...geometry.coordinates as Array<[number, number]>);
    } else if (geometry.type === "Polygon") {
        coords.push(...(geometry.coordinates[0] as Array<[number, number]>));
    } else if (geometry.type === "MultiPoint") {
        coords.push(...(geometry.coordinates as Array<[number, number]>));
    } else if (geometry.type === "MultiLineString") {
        geometry.coordinates.forEach(line => {
            coords.push(...(line as Array<[number, number]>));
        });
    } else if (geometry.type === "MultiPolygon") {
        geometry.coordinates.forEach(polygon => {
            coords.push(...(polygon[0] as Array<[number, number]>));
        });
    }
    return coords;
}

return (
    <div style={{ height: "100vh", width: "100%", position: "relative" }}>
        {/* Champ de recherche en haut à gauche (décalé pour éviter les boutons de zoom) */}
        <div style={{
            position: "absolute",
            top: "10px",
            left: "100px", // Décalé à droite des boutons de zoom (+/-)
            zIndex: 1000,
            background: "white",
            padding: "8px",
            borderRadius: "6px",
            boxShadow: "0 2px 6px rgba(0,0,0,0.3)"
        }}>
            <form onSubmit={handleSearch} style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <input
                    type="text"
                    placeholder="Rechercher un lieu à Strasbourg..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{
                        padding: "6px 12px",
                        border: "1px solid #ccc",
                        borderRadius: "4px",
                        fontSize: "14px",
                        width: "250px"
                    }}
                />
                <button
                    type="submit"
                    style={{
                        padding: "6px 12px",
                        background: "#8A33A6",
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                        cursor: "pointer",
                        fontSize: "14px"
                    }}
                >
                    ⌕
                </button>
            </form>
        </div>

        {loading && (
            <div style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                zIndex: 1000,
                fontSize: "18px",
                fontWeight: "bold",
            }}>
                Chargement de la carte...
            </div>
        )}
        <div ref={mapRef} style={{ height: "100%", width: "100%" }} />
    </div>
);
}
