import { useEffect, useRef, useState } from "react";
import type { FeatureCollection, Geometry, GeoJsonProperties } from "geojson";
import osmtogeojson from "osmtogeojson";
//import { mergeXml } from "simple-xml-merge";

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

    // Liste des fichiers OSM à charger et fusionner
    const osmFiles = ["map.osm"]

    useEffect(() => {
        async function initMap() {
            try {
                // Importer dynamiquement Leaflet
                const L = await import("leaflet");
                await import("leaflet/dist/leaflet.css");

                // Créer la carte
                const map = L.map(mapRef.current!).setView([48.6120, 7.7885], 15);

                // Ajouter un simple rectangle de couleur grise comme fond (pas de tuile internet)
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

                let allFeatures: any[] = [];
                // Set to track already-added features (prevent duplicates when merging multiple OSM files)
                const seenFeatureKeys = new Set<string>();

                // Charger TOUS les fichiers OSM et fusionner les features
                for (const osmFile of osmFiles) {
                    try {
                        const response = await fetch(`./${osmFile}`);
                        const text = await response.text();
                        const xml = new DOMParser().parseFromString(text, "text/xml");
                        const geojson = osmtogeojson(xml) as FeatureCollection<Geometry, GeoJsonProperties>;

                        // Ajouter toutes les features à la liste en évitant les doublons
                        if (geojson.features.length > 0) {
                            for (const feature of geojson.features) {
                                // Prefer using feature.id when available (osmtogeojson often sets ids like 'way/123')
                                const idKey = feature.id ? String(feature.id) : null;
                                const signature = idKey ?? JSON.stringify({
                                    geom: feature.geometry,
                                    tags: feature.properties?.tags || feature.properties || {}
                                });

                                if (!seenFeatureKeys.has(signature)) {
                                    seenFeatureKeys.add(signature);
                                    allFeatures.push(feature);
                                }
                            }
                        }
                    } catch (err) {
                        console.warn(`Impossible de charger ${osmFile}:`, err);
                    }
                }

                // Créer un FeatureCollection fusionné
                const mergedGeojson: FeatureCollection<Geometry, GeoJsonProperties> = {
                    type: "FeatureCollection",
                    features: allFeatures
                };

                // Debug: nombre de features fusionnées
                console.log("merged features:", mergedGeojson.features.length);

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
