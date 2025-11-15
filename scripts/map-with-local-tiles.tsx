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
    const [useLocalTiles, setUseLocalTiles] = useState(false); // Mode tuiles locales
    const searchMarkerRef = useRef<any>(null);

    useEffect(() => {
        async function initMap() {
            try {
                const L = await import("leaflet");
                await import("leaflet/dist/leaflet.css");

                const map = L.map(mapRef.current!).setView([48.6120, 7.7885], 15);

                // Choisir entre tuiles locales ou fond vide
                if (useLocalTiles) {
                    // Utiliser les tuiles téléchargées localement
                    L.tileLayer("/tiles/{z}/{x}/{y}.png", {
                        attribution: 'Tuiles OSM locales - Robertsau, Strasbourg',
                        maxZoom: 18,
                        minZoom: 12,
                        // Bounds pour limiter à la zone téléchargée
                        bounds: [
                            [48.6000, 7.7700], // Sud-Ouest
                            [48.6200, 7.8000]  // Nord-Est
                        ]
                    }).addTo(map);
                } else {
                    // Fond vide comme actuellement
                    const canvas = document.createElement('canvas');
                    canvas.width = canvas.height = 1;
                    const ctx = canvas.getContext('2d')!;
                    ctx.fillStyle = '#f8f9fa';
                    ctx.fillRect(0, 0, 1, 1);

                    L.tileLayer(canvas.toDataURL(), {
                        attribution: 'Données OSM locales - Robertsau, Strasbourg',
                        maxZoom: 20,
                        minZoom: 0
                    }).addTo(map);
                }

                await loadOSMData(map);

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
    }, [useLocalTiles]);

    const loadOSMData = async (map: any) => {
        // Votre fonction loadOSMData existante reste identique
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

            const filteredFeatures = geojson.features.filter((feature: any) => {
                const tags = feature.properties.tags || {};
                const geomType = feature.geometry?.type;

                if (geomType === "Point") {
                    return false;
                }

                return (
                    tags.highway ||
                    tags.building ||
                    (tags.landuse === "forest" || tags.landuse === "grass" || tags.landuse === "residential") ||
                    tags.waterway ||
                    tags.railway
                );
            });

            const L = await import("leaflet");

            L.geoJSON({
                type: "FeatureCollection",
                features: filteredFeatures
            } as any, {
                style: (feature: any) => {
                    const tags = feature.properties.tags || {};
                    const zoom = map.getZoom();

                    if (tags.building) {
                        return {
                            color: "#8b4513",
                            weight: zoom > 16 ? 1.5 : 1,
                            fillColor: "#d2691e",
                            fillOpacity: zoom > 15 ? 0.8 : 0.6,
                            fillRule: "nonzero"
                        } as any;
                    }

                    if (tags.highway) {
                        const roadWeight = zoom > 16 ? 4 : zoom > 14 ? 3 : 2;
                        const roadTypes = {
                            motorway: "#e892a2",
                            trunk: "#f9b29c",
                            primary: "#fdd663",
                            secondary: "#666666",
                            tertiary: "#888888",
                            residential: "#999999"
                        };
                        return {
                            color: roadTypes[tags.highway as keyof typeof roadTypes] || "#666666",
                            weight: roadWeight,
                            fillOpacity: 0,
                            fillRule: "nonzero"
                        } as any;
                    }

                    if (tags.waterway || tags.natural === "water") {
                        return {
                            color: "#0066cc",
                            weight: 3,
                            fillColor: "#4a90e2",
                            fillOpacity: 0.5,
                            fillRule: "nonzero"
                        } as any;
                    }

                    if (tags.railway) {
                        return {
                            color: "#444444",
                            weight: 3,
                            fillOpacity: 0,
                            dashArray: "8, 4"
                        } as any;
                    }

                    if (tags.landuse) {
                        return {
                            color: "#228b22",
                            fillColor: "#32cd32",
                            fillOpacity: zoom > 15 ? 0.6 : 0.4,
                            weight: zoom > 16 ? 1.5 : 1,
                            fillRule: "nonzero"
                        } as any;
                    }

                    const geomType = feature.geometry?.type;
                    if (geomType === "Polygon" || geomType === "MultiPolygon") {
                        return {
                            color: "#cccccc",
                            weight: 0.5,
                            fillOpacity: 0.1,
                            fillRule: "nonzero"
                        } as any;
                    }

                    return {
                        color: "#aaaaaa",
                        fillOpacity: 0,
                        weight: 1
                    } as any;
                },
                onEachFeature: (feature: any, layer: any) => {
                    const tags = feature.properties.tags || {};

                    if (tags.name && (tags.highway || tags.building)) {
                        let popupContent = `<strong>${tags.name}</strong><br>`;
                        if (tags.highway) popupContent += `Route: ${tags.highway}`;
                        if (tags.building) popupContent += `Bâtiment: ${tags.building}`;
                        layer.bindPopup(popupContent);
                    }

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

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchTerm.trim() || !mapInstance) return;

        try {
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
            {/* Toggle pour basculer entre les modes */}
            <div style={{
                position: "absolute",
                top: "10px",
                right: "10px",
                zIndex: 2000,
                background: "white",
                padding: "8px",
                borderRadius: "6px",
                boxShadow: "0 2px 6px rgba(0,0,0,0.3)"
            }}>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                    <input
                        type="checkbox"
                        checked={useLocalTiles}
                        onChange={(e) => setUseLocalTiles(e.target.checked)}
                    />
                    <span style={{ fontSize: "12px" }}>
                        {useLocalTiles ? "Tuiles locales" : "Fond vide"}
                    </span>
                </label>
            </div>

            {/* Votre interface de recherche existante */}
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

            {/* Indicateur de chargement */}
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