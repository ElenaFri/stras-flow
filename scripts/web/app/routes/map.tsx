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

    useEffect(() => {
        async function initMap() {
            try {
                // Importer dynamiquement Leaflet
                const L = await import("leaflet");
                await import("leaflet/dist/leaflet.css");

                // Créer la carte
                const map = L.map(mapRef.current!).setView([48.6120, 7.7885], 15);

                // Charger le fichier OSM
                const response = await fetch("./map.osm");
                const text = await response.text();
                const xml = new DOMParser().parseFromString(text, "text/xml");
                const geojson = osmtogeojson(xml) as FeatureCollection<Geometry, GeoJsonProperties>;

                // Calculer les limites et adapter la vue
                if (geojson.features.length > 0) {
                    let minLat = 90, maxLat = -90, minLon = 180, maxLon = -180;

                    geojson.features.forEach((feature: any) => {
                        const coords = extractCoordinates(feature.geometry);
                        coords.forEach(([lon, lat]: any[]) => {
                            minLat = Math.min(minLat, lat);
                            maxLat = Math.max(maxLat, lat);
                            minLon = Math.min(minLon, lon);
                            maxLon = Math.max(maxLon, lon);
                        });
                    });

                    const bounds = L.latLngBounds([[minLat, minLon], [maxLat, maxLon]]);
                    map.fitBounds(bounds);
                }

                // Ajouter les données GeoJSON à la carte
                L.geoJSON(geojson, {
                    style: {
                        color: "#3388ff",
                        weight: 2,
                        opacity: 0.8,
                    },
                    pointToLayer: (_feature, latlng) => {
                        return L.circleMarker(latlng, {
                            radius: 4,
                            fillColor: "#3388ff",
                            color: "#000",
                            weight: 1,
                            opacity: 1,
                            fillOpacity: 0.8,
                        });
                    },
                }).addTo(map);

                setLoading(false);
            } catch (err) {
                console.error("Erreur lors du chargement de la carte:", err);
                setLoading(false);
            }
        }

        initMap();
    }, []);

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
