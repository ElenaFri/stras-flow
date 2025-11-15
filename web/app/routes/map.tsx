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
    const [loadingProgress, setLoadingProgress] = useState(0);
    const searchMarkerRef = useRef<any>(null); // Référence pour le marqueur de recherche

    useEffect(() => {
        async function initMap() {
            try {
                // Importer dynamiquement Leaflet
                const L = await import("leaflet");
                await import("leaflet/dist/leaflet.css");

                // Créer la carte
                const map = L.map(mapRef.current!).setView([48.6120, 7.7885], 15);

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

                // Charger les données OSM de manière optimisée
                await loadOSMData(map);

                // Désactiver les interactions de la carte sur la zone de recherche
                const searchContainer = document.querySelector('.search-container') as HTMLElement;
                if (searchContainer) {
                    L.DomEvent.disableClickPropagation(searchContainer);
                    L.DomEvent.disableScrollPropagation(searchContainer);
                }

                setMapInstance(map);
                setLoading(false);
            } catch (err) {
                console.error("Erreur lors du chargement de la carte:", err);
                setLoading(false);
            }
        }

        initMap();
    }, []);

    // Fonction simplifiée pour charger les données OSM
    const loadOSMData = async (map: any) => {
        try {
            setLoadingProgress(10);
            const response = await fetch('./map.osm');
            setLoadingProgress(30);
            const text = await response.text();
            setLoadingProgress(60);
            const xml = new DOMParser().parseFromString(text, "text/xml");
            setLoadingProgress(80);
            const geojson = osmtogeojson(xml) as FeatureCollection<Geometry, GeoJsonProperties>;
            setLoadingProgress(90);

            // Filtrer les données pour ne garder que l'essentiel
            const filteredFeatures = geojson.features.filter((feature: any) => {
                const tags = feature.properties.tags || {};
                const geomType = feature.geometry?.type;

                // Exclure complètement tous les points
                if (geomType === "Point") {
                    return false;
                }

                // Garder UNIQUEMENT les éléments explicitement souhaités
                return (
                    tags.highway ||           // Routes uniquement
                    tags.building ||          // Bâtiments uniquement
                    (tags.landuse === "forest" || tags.landuse === "grass" || tags.landuse === "residential") || // Seulement certains landuse
                    tags.waterway ||          // Cours d'eau
                    tags.railway              // Voies ferrées
                    // Plus de condition générale - tout le reste est exclu !
                );
            });

            console.log(`Chargement: ${geojson.features.length} -> ${filteredFeatures.length} features filtrées`);

            // Ajouter les données à la carte avec gestion des niveaux de zoom
            const L = await import("leaflet");

            L.geoJSON({
                type: "FeatureCollection",
                features: filteredFeatures
            } as any, {
                style: (feature: any) => {
                    const tags = feature.properties.tags || {};
                    const zoom = map.getZoom();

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
                onEachFeature: (feature: any, layer: any) => {
                    const tags = feature.properties.tags || {};

                    // Popup seulement pour les éléments nommés importants
                    if (tags.name && (tags.highway || tags.building)) {
                        let popupContent = `<strong>${tags.name}</strong><br>`;
                        if (tags.highway) popupContent += `Route: ${tags.highway}`;
                        if (tags.building) popupContent += `Bâtiment: ${tags.building}`;
                        layer.bindPopup(popupContent);
                    }

                    // Gestion des couches - amener les espaces verts à l'arrière-plan
                    try {
                        if (tags.landuse || (!tags.building && !tags.highway && !tags.waterway && !tags.railway)) {
                            layer.bringToBack && layer.bringToBack();
                        }
                    } catch (e) {
                        // Ignorer les erreurs de couches
                    }
                }
            }).addTo(map);

            setLoadingProgress(100);

        } catch (err) {
            console.error("Erreur lors du chargement des données OSM:", err);
        }
    };

    // Fonction de recherche
    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchTerm.trim() || !mapInstance) return;

        try {
            // Supprimer le marqueur précédent s'il existe
            if (searchMarkerRef.current) {
                mapInstance.removeLayer(searchMarkerRef.current);
                searchMarkerRef.current = null;
            }

            const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchTerm + ', Strasbourg')}&limit=1`);
            const data = await response.json();

            if (data && data.length > 0) {
                const result = data[0];
                const lat = parseFloat(result.lat);
                const lon = parseFloat(result.lon);

                mapInstance.setView([lat, lon], 16);

                const L = await import("leaflet");
                const marker = L.marker([lat, lon])
                    .addTo(mapInstance)
                    .bindPopup(`📍 ${result.display_name}`)
                    .openPopup();

                // Stocker la référence du nouveau marqueur
                searchMarkerRef.current = marker;
            } else {
                alert("Aucun résultat trouvé pour cette recherche");
            }
        } catch (error) {
            console.error("Erreur lors de la recherche:", error);
            alert("Erreur lors de la recherche");
        }
    };

    return (
        <div style={{ height: "100vh", width: "100%", position: "relative" }}>
            {/* Champ de recherche */}
            <div
                className="search-container"
                style={{
                    position: "absolute",
                    top: "10px",
                    left: "100px",
                    zIndex: 2000,
                    background: "white",
                    padding: "8px",
                    borderRadius: "6px",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.3)",
                    pointerEvents: "auto"
                }}
            >
                <form onSubmit={handleSearch} style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <input
                        type="text"
                        placeholder="Rechercher un lieu à Strasbourg..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        onFocus={(e) => e.target.select()}
                        autoComplete="off"
                        style={{
                            padding: "6px 12px",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                            fontSize: "14px",
                            width: "250px",
                            outline: "none",
                            pointerEvents: "auto",
                            color: "black",
                            backgroundColor: "white"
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

            <div ref={mapRef} style={{ height: "100%", width: "100%" }} />
        </div>
    );
}