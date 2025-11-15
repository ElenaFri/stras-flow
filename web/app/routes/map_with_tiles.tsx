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
    const [loadingProgress, setLoadingProgress] = useState(0);

    // Configuration des tuiles (diviser la carte en grille)
    const TILE_SIZE = 0.01; // Taille d'une tuile en degrés (environ 1km)
    const CENTER_LAT = 48.6120;
    const CENTER_LON = 7.7885;
    const GRID_SIZE = 4; // Grille 4x4 tuiles pour commencer

    // Cache pour les données géojson par tuile + cache global
    const tileCache = useRef<Map<string, any>>(new Map());
    const globalDataCache = useRef<FeatureCollection<Geometry, GeoJsonProperties> | null>(null);

    useEffect(() => {
        async function initMap() {
            try {
                // Importer dynamiquement Leaflet
                const L = await import("leaflet");
                await import("leaflet/dist/leaflet.css");

                // Créer la carte
                const map = L.map(mapRef.current!).setView([CENTER_LAT, CENTER_LON], 15);

                // Ajouter un fond de carte simple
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

                // Précharger les données OSM en arrière-plan
                loadOSMDataBackground();

                // Charger les tuiles initiales visibles
                await loadVisibleTiles(map, lg);

                // Écouter les événements de déplacement/zoom pour charger de nouvelles tuiles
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

    // Préchargement des données OSM en arrière-plan
    const loadOSMDataBackground = async () => {
        if (globalDataCache.current) return;

        try {
            setLoadingProgress(10);
            const response = await fetch('./map.osm');
            setLoadingProgress(30);
            const text = await response.text();
            setLoadingProgress(60);
            const xml = new DOMParser().parseFromString(text, "text/xml");
            setLoadingProgress(80);
            const geojson = osmtogeojson(xml) as FeatureCollection<Geometry, GeoJsonProperties>;
            setLoadingProgress(100);

            globalDataCache.current = geojson;
            console.log(`Données OSM chargées: ${geojson.features.length} features`);
        } catch (err) {
            console.error("Erreur lors du préchargement des données OSM:", err);
        }
    };

    // Calculer quelles tuiles sont visibles dans la vue actuelle
    const getVisibleTileKeys = (map: any): string[] => {
        const bounds = map.getBounds();
        const zoom = map.getZoom();

        // Adapter la taille des tuiles selon le zoom
        const effectiveTileSize = zoom > 16 ? TILE_SIZE / 2 : TILE_SIZE;
        const tilesPerSide = zoom > 16 ? GRID_SIZE * 2 : GRID_SIZE;

        const southWest = bounds.getSouthWest();
        const northEast = bounds.getNorthEast();

        const startX = Math.floor((southWest.lng - (CENTER_LON - tilesPerSide * effectiveTileSize / 2)) / effectiveTileSize);
        const endX = Math.ceil((northEast.lng - (CENTER_LON - tilesPerSide * effectiveTileSize / 2)) / effectiveTileSize);
        const startY = Math.floor((southWest.lat - (CENTER_LAT - tilesPerSide * effectiveTileSize / 2)) / effectiveTileSize);
        const endY = Math.ceil((northEast.lat - (CENTER_LAT - tilesPerSide * effectiveTileSize / 2)) / effectiveTileSize);

        const tileKeys: string[] = [];
        for (let x = Math.max(0, startX); x <= Math.min(tilesPerSide - 1, endX); x++) {
            for (let y = Math.max(0, startY); y <= Math.min(tilesPerSide - 1, endY); y++) {
                tileKeys.push(`${x}_${y}_z${zoom}`);
            }
        }

        return tileKeys;
    };

    // Charger les tuiles visibles
    const loadVisibleTiles = async (map: any, lg: any) => {
        const visibleTiles = getVisibleTileKeys(map);
        const newTiles = visibleTiles.filter(tile => !loadedTiles.has(tile));

        if (newTiles.length === 0) return;

        try {
            // Charger les nouvelles tuiles en parallèle (mais pas plus de 4 en même temps)
            const batchSize = 4;
            for (let i = 0; i < newTiles.length; i += batchSize) {
                const batch = newTiles.slice(i, i + batchSize);
                await Promise.all(batch.map(tileKey => loadTile(tileKey, lg, map.getZoom())));
            }

            setLoadedTiles(prev => new Set([...prev, ...newTiles]));

        } catch (err) {
            console.warn("Erreur lors du chargement des tuiles:", err);
        }
    };

    // Charger une tuile spécifique
    const loadTile = async (tileKey: string, lg: any, zoom: number) => {
        // Vérifier le cache
        if (tileCache.current.has(tileKey)) {
            const cachedData = tileCache.current.get(tileKey);
            addGeoJsonToMap(cachedData, lg, zoom);
            return;
        }

        try {
            // Attendre que les données globales soient chargées
            if (!globalDataCache.current) {
                await new Promise(resolve => {
                    const checkData = () => {
                        if (globalDataCache.current) {
                            resolve(null);
                        } else {
                            setTimeout(checkData, 100);
                        }
                    };
                    checkData();
                });
            }

            // Filtrer les features pour cette tuile
            const filteredFeatures = filterFeaturesByTile(globalDataCache.current!.features, tileKey);

            const tileGeojson = {
                type: "FeatureCollection",
                features: filteredFeatures
            };

            // Mettre en cache
            tileCache.current.set(tileKey, tileGeojson);

            // Ajouter à la carte
            addGeoJsonToMap(tileGeojson, lg, zoom);

        } catch (err) {
            console.warn(`Impossible de charger la tuile ${tileKey}:`, err);
        }
    };

    // Filtrer les features par zone géographique de la tuile
    const filterFeaturesByTile = (features: any[], tileKey: string): any[] => {
        const [x, y, zoomPart] = tileKey.split('_');
        const zoom = parseInt(zoomPart.substring(1));
        const effectiveTileSize = zoom > 16 ? TILE_SIZE / 2 : TILE_SIZE;
        const tilesPerSide = zoom > 16 ? GRID_SIZE * 2 : GRID_SIZE;

        const minLat = CENTER_LAT - tilesPerSide * effectiveTileSize / 2 + parseInt(y) * effectiveTileSize;
        const maxLat = minLat + effectiveTileSize;
        const minLon = CENTER_LON - tilesPerSide * effectiveTileSize / 2 + parseInt(x) * effectiveTileSize;
        const maxLon = minLon + effectiveTileSize;

        return features.filter(feature => {
            const coords = extractCoordinates(feature.geometry);
            return coords.some(([lon, lat]) =>
                lat >= minLat && lat <= maxLat &&
                lon >= minLon && lon <= maxLon
            );
        });
    };

    // Ajouter un GeoJSON à la carte avec optimisations selon le zoom
    const addGeoJsonToMap = (geojson: any, lg: any, zoom: number) => {
        import("leaflet").then(L => {
            // Limiter le nombre d'éléments affichés selon le zoom
            const maxFeatures = zoom > 17 ? 2000 : zoom > 15 ? 1000 : 500;
            const features = geojson.features.slice(0, maxFeatures);

            console.log(`Affichage de ${features.length} features (zoom: ${zoom})`);

            // Filtrer les features pour ne garder que l'essentiel (pas de points d'intérêt)
            const essentialFeatures = features.filter((feature: any) => {
                const tags = feature.properties.tags || {};
                const geomType = feature.geometry?.type;

                // Garder seulement les éléments essentiels de l'infrastructure
                return (
                    tags.highway ||           // Routes
                    tags.building ||          // Bâtiments
                    tags.landuse ||           // Utilisation du terrain
                    tags.natural ||           // Éléments naturels (rivières, etc.)
                    tags.waterway ||          // Cours d'eau
                    tags.railway ||           // Voies ferrées
                    // Exclure tous les points d'intérêt, commerces, etc.
                    (geomType !== "Point" && !tags.shop && !tags.amenity && !tags.tourism && !tags.leisure)
                );
            });

            console.log(`Filtrage: ${features.length} -> ${essentialFeatures.length} features (zoom: ${zoom})`);

            L.geoJSON({ type: "FeatureCollection", features: essentialFeatures }, {
                style: (feature: any) => {
                    const tags = feature.properties.tags || {};

                    // Bâtiments
                    if (tags.building) {
                        return {
                            color: "#6b0e00",
                            weight: zoom > 16 ? 1 : 0.5,
                            fillColor: "#cc4444",
                            fillOpacity: zoom > 15 ? 0.6 : 0.4,
                            fillRule: "nonzero"
                        } as any;
                    }

                    // Routes
                    if (tags.highway) {
                        const roadWeight = zoom > 16 ? 3 : zoom > 14 ? 2 : 1;
                        return {
                            color: "#424242",
                            weight: roadWeight,
                            fillOpacity: 0,
                            fillRule: "nonzero"
                        } as any;
                    }

                    // Cours d'eau
                    if (tags.waterway || tags.natural === "water") {
                        return {
                            color: "#0066cc",
                            weight: 2,
                            fillOpacity: 0,
                            fillRule: "nonzero"
                        } as any;
                    }

                    // Voies ferrées
                    if (tags.railway) {
                        return {
                            color: "#666666",
                            weight: 2,
                            fillOpacity: 0,
                            dashArray: "5, 5"
                        } as any;
                    }

                    // Espaces verts
                    if (tags.landuse) {
                        return {
                            color: "#33aa33",
                            fillColor: "#66dd66",
                            fillOpacity: zoom > 15 ? 0.45 : 0.3,
                            weight: zoom > 16 ? 1 : 0.5,
                            fillRule: "nonzero"
                        } as any;
                    }

                    // Polygones non étiquetés - style très discret
                    const geomType = feature.geometry?.type;
                    if (geomType === "Polygon" || geomType === "MultiPolygon") {
                        return {
                            color: "#e0e0e0",
                            weight: 0.5,
                            fillOpacity: 0.05,
                            fillRule: "nonzero"
                        } as any;
                    }

                    // Lignes par défaut - très discrètes
                    return {
                        color: "#cccccc",
                        fillOpacity: 0,
                        weight: 0.5
                    } as any;
                },
                // Pas de points - on exclut complètement les points d'intérêt
                pointToLayer: () => null,
                onEachFeature: (feature: any, layer: any) => {
                    const tags = feature.properties.tags || {};

                    // Popup seulement pour les éléments nommés importants (routes et bâtiments principalement)
                    if (tags.name && (tags.highway || tags.building)) {
                        let popupContent = `<strong>${tags.name}</strong><br>`;
                        if (tags.highway) popupContent += `Route: ${tags.highway}`;
                        if (tags.building) popupContent += `Bâtiment: ${tags.building}`;
                        layer.bindPopup(popupContent);
                    }

                    // Gestion des couches - amener les espaces verts et polygones vides à l'arrière-plan
                    try {
                        if (tags.landuse || (!tags.building && !tags.highway && !tags.waterway && !tags.railway)) {
                            layer.bringToBack && layer.bringToBack();
                        }
                    } catch (e) {
                        // Ignorer les erreurs de couches
                    }

                    // Interactions simplifiées seulement pour les routes et bâtiments aux zooms élevés
                    if (zoom > 15 && (tags.highway || tags.building)) {
                        layer.on && layer.on("mouseover", () => {
                            try {
                                layer.setStyle && layer.setStyle({
                                    weight: (layer.options.weight || 1) + 1
                                });
                            } catch (e) { }
                        });
                        layer.on && layer.on("mouseout", () => {
                            try {
                                layer.setStyle && layer.setStyle({
                                    weight: layer.options.weight || 1
                                });
                            } catch (e) { }
                        });
                    }
                }
            } as any).addTo(lg);
        });
    };

    // Fonction de recherche
    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchTerm.trim() || !mapInstance) return;

        try {
            const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchTerm + ', Strasbourg')}&limit=1`);
            const data = await response.json();

            if (data && data.length > 0) {
                const result = data[0];
                const lat = parseFloat(result.lat);
                const lon = parseFloat(result.lon);

                mapInstance.setView([lat, lon], 16);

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

    // Fonction utilitaire pour extraire les coordonnées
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
            {/* Champ de recherche */}
            <div style={{
                position: "absolute",
                top: "10px",
                left: "100px",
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
                            padding: "8px 14px",
                            background: "#8A33A6",
                            color: "white",
                            border: "none",
                            borderRadius: "4px",
                            cursor: "pointer",
                            fontSize: "18px",
                            lineHeight: "1",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center"
                        }}
                    >
                        ⌕
                    </button>
                </form>
            </div>

            {/* Indicateur de chargement avec progression */}
            {loading && (
                <div style={{
                    position: "absolute",
                    top: "50%",
                    left: "50%",
                    transform: "translate(-50%, -50%)",
                    zIndex: 1000,
                    fontSize: "18px",
                    fontWeight: "bold",
                    textAlign: "center"
                }}>
                    <div>Chargement de la carte...</div>
                    {loadingProgress > 0 && (
                        <div style={{ marginTop: "10px" }}>
                            <div style={{
                                width: "200px",
                                height: "6px",
                                backgroundColor: "#f0f0f0",
                                borderRadius: "3px",
                                overflow: "hidden"
                            }}>
                                <div style={{
                                    width: `${loadingProgress}%`,
                                    height: "100%",
                                    backgroundColor: "#8A33A6",
                                    transition: "width 0.3s ease"
                                }}></div>
                            </div>
                            <div style={{ marginTop: "5px", fontSize: "14px" }}>
                                {loadingProgress}% - Données OSM
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Informations sur les tuiles chargées */}
            {!loading && loadedTiles.size > 0 && (
                <div style={{
                    position: "absolute",
                    bottom: "10px",
                    left: "10px",
                    zIndex: 1000,
                    background: "rgba(255,255,255,0.9)",
                    padding: "5px 10px",
                    borderRadius: "4px",
                    fontSize: "12px",
                    color: "#666"
                }}>
                    Tuiles chargées: {loadedTiles.size}
                </div>
            )}

            <div ref={mapRef} style={{ height: "100%", width: "100%" }} />
        </div>
    );
}