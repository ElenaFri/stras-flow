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
    const [useLocalTiles, setUseLocalTiles] = useState(true); // Toujours utiliser les tuiles locales
    const searchMarkerRef = useRef<any>(null);
    const tileLayerRef = useRef<any>(null); // Référence pour la couche de tuiles

    useEffect(() => {
        async function initMap() {
            try {
                // Importer dynamiquement Leaflet
                const L = await import("leaflet");
                await import("leaflet/dist/leaflet.css");

                // Créer la carte
                const map = L.map(mapRef.current!).setView([48.6120, 7.7885], 15);

                // Créer un fond vert simple
                const canvas = document.createElement('canvas');
                canvas.width = canvas.height = 1;
                const ctx = canvas.getContext('2d')!;
                ctx.fillStyle = '#58A84C'; // Vert spécifié
                ctx.fillRect(0, 0, 1, 1);

                const greenBackground = L.tileLayer(canvas.toDataURL(), {
                    attribution: 'Carte OSM - Robertsau, Strasbourg',
                    maxZoom: 20,
                    minZoom: 0
                });

                // Ajouter le fond vert à la carte
                greenBackground.addTo(map);
                tileLayerRef.current = greenBackground;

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

    // Fonctions helper pour afficher le texte le long des chemins (solution SVG native)
    const addTextAlongPath = (layer: any, text: string, map: any) => {
        if (!layer._path) return;

        const path = layer._path;
        const svg = path.closest('svg');
        if (!svg) return;

        // Créer un élément textPath SVG simple
        const pathId = `path-${Math.random().toString(36).substr(2, 9)}`;

        // Ajouter un ID au path pour le référencer
        path.id = pathId;

        // Créer l'élément text avec textPath
        const textElement = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        textElement.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif';
        textElement.style.fontSize = map.getZoom() > 16 ? '12px' : '11px';
        textElement.style.fontWeight = 'bold';
        textElement.style.fill = '#2c3e50';
        textElement.style.stroke = 'rgba(255,255,255,0.9)';
        textElement.style.strokeWidth = '3px';
        textElement.style.paintOrder = 'stroke fill';
        textElement.style.letterSpacing = '0.3px';
        textElement.style.pointerEvents = 'none';

        const textPath = document.createElementNS('http://www.w3.org/2000/svg', 'textPath');
        textPath.setAttributeNS('http://www.w3.org/1999/xlink', 'href', `#${pathId}`);
        textPath.setAttribute('startOffset', '50%');
        textPath.setAttribute('text-anchor', 'middle');
        textPath.textContent = text;

        textElement.appendChild(textPath);
        svg.appendChild(textElement);

        // Stocker la référence pour le nettoyage
        if (!layer._textElements) layer._textElements = [];
        layer._textElements.push(textElement);
    }; const removeTextFromPath = (layer: any) => {
        if (layer._textElements) {
            layer._textElements.forEach((element: any) => {
                if (element.parentNode) {
                    element.parentNode.removeChild(element);
                }
            });
            layer._textElements = [];
        }
    };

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

                    // Bâtiments - bien visibles sur fond clair
                    if (tags.building) {
                        return {
                            color: "#8b4513",
                            weight: zoom > 16 ? 1.5 : 1,
                            fillColor: "#d2691e",
                            fillOpacity: zoom > 15 ? 0.8 : 0.6,
                            fillRule: "nonzero"
                        } as any;
                    }

                    // Routes - bien contrastées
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

                    // Cours d'eau - bien visibles
                    if (tags.waterway || tags.natural === "water") {
                        return {
                            color: "#0066cc",
                            weight: 3,
                            fillColor: "#4a90e2",
                            fillOpacity: 0.5,
                            fillRule: "nonzero"
                        } as any;
                    }

                    // Voies ferrées
                    if (tags.railway) {
                        return {
                            color: "#444444",
                            weight: 3,
                            fillOpacity: 0,
                            dashArray: "8, 4"
                        } as any;
                    }

                    // Espaces verts - bien contrastés
                    if (tags.landuse) {
                        return {
                            color: "#228b22",
                            fillColor: "#32cd32",
                            fillOpacity: zoom > 15 ? 0.6 : 0.4,
                            weight: zoom > 16 ? 1.5 : 1,
                            fillRule: "nonzero"
                        } as any;
                    }

                    // Polygones non étiquetés - très discrets
                    const geomType = feature.geometry?.type;
                    if (geomType === "Polygon" || geomType === "MultiPolygon") {
                        return {
                            color: "#cccccc",
                            weight: 0.5,
                            fillOpacity: 0.1,
                            fillRule: "nonzero"
                        } as any;
                    }

                    // Lignes par défaut - discrètes
                    return {
                        color: "#aaaaaa",
                        fillOpacity: 0,
                        weight: 1
                    } as any;
                },
                onEachFeature: (feature: any, layer: any) => {
                    const tags = feature.properties.tags || {};

                    // Popup pour les éléments nommés (bâtiments seulement)
                    if (tags.name && tags.building) {
                        let popupContent = `<strong>${tags.name}</strong><br>Bâtiment: ${tags.building}`;
                        layer.bindPopup(popupContent);
                    }

                    // Affichage des noms de rues le long du chemin (solution SVG native)
                    if (tags.name && tags.highway && map.getZoom() > 14) {
                        // Ajouter le texte après que la couche soit ajoutée à la carte
                        setTimeout(() => {
                            addTextAlongPath(layer, tags.name, map);
                        }, 100);
                    }

                    // Gestion dynamique selon le zoom
                    map.on('zoomend', () => {
                        const currentZoom = map.getZoom();

                        if (tags.name && tags.highway) {
                            // Nettoyer les anciens textes
                            removeTextFromPath(layer);

                            if (currentZoom > 14) {
                                // Ajouter le texte le long du chemin
                                setTimeout(() => {
                                    addTextAlongPath(layer, tags.name, map);
                                }, 100);
                            }
                        }
                    });                    // Gestion des couches - amener les espaces verts à l'arrière-plan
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

            const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&q=${encodeURIComponent(searchTerm + ', Strasbourg')}&limit=1`);
            const data = await response.json();

            if (data && data.length > 0) {
                const result = data[0];
                const lat = parseFloat(result.lat);
                const lon = parseFloat(result.lon);

                mapInstance.setView([lat, lon], 16);

                const L = await import("leaflet");

                // Créer une icône standard mais en rose et plus grande
                const pinkIcon = new L.Icon({
                    iconUrl: `data:image/svg+xml;base64,${btoa(`
                        <svg width="35" height="57" viewBox="0 0 35 57" xmlns="http://www.w3.org/2000/svg">
                            <path d="M17.5 0C7.8 0 0 7.8 0 17.5c0 9.6 17.5 39.5 17.5 39.5s17.5-29.9 17.5-39.5C35 7.8 27.2 0 17.5 0z" fill="#8A33A6"/>
                            <circle cx="17.5" cy="17.5" r="7" fill="white"/>
                        </svg>
                    `)}`,
                    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
                    iconSize: [35, 57],
                    iconAnchor: [17, 57],
                    popupAnchor: [1, -50],
                    shadowSize: [50, 50]
                });

                // Créer une popup avec nom et adresse formatée
                const formatAddress = (result: any) => {
                    console.log('Données reçues:', result); // Debug
                    const address = result.address || {};
                    console.log('Adresse:', address); // Debug

                    const name = result.name || address.amenity || address.shop || address.building;

                    // Construire l'adresse : numéro + voie
                    const streetParts = [];
                    if (address.house_number) streetParts.push(address.house_number);
                    if (address.road) streetParts.push(address.road);

                    const streetAddress = streetParts.join(' ');

                    // Code postal et ville
                    const cityParts = [];
                    if (address.postcode) cityParts.push(address.postcode);
                    if (address.city || address.town || address.village) {
                        cityParts.push(address.city || address.town || address.village);
                    }
                    const cityAddress = cityParts.join(' ');

                    // Construire le contenu de la popup
                    let popupContent = '';

                    // Nom du lieu
                    if (name) {
                        popupContent += `<strong>${name}</strong>`;
                    }

                    // Adresse rue
                    if (streetAddress) {
                        if (popupContent) popupContent += '<br>';
                        popupContent += streetAddress;
                    }

                    // Ville et code postal
                    if (cityAddress) {
                        if (popupContent) popupContent += '<br>';
                        popupContent += cityAddress;
                    }

                    // Si aucune info détaillée, utiliser display_name
                    if (!popupContent) {
                        popupContent = result.display_name;
                    }

                    console.log('Popup content:', popupContent); // Debug
                    return popupContent;
                };

                const marker = L.marker([lat, lon], { icon: pinkIcon })
                    .addTo(mapInstance)
                    .bindPopup(formatAddress(result))
                    .openPopup();                // Stocker la référence du nouveau marqueur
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
                    left: "60px",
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
                            background: "#C997EA",
                            color: "white",
                            border: "none",
                            borderRadius: "4px",
                            cursor: "pointer",
                            fontSize: "22px",
                            lineHeight: "1",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center"
                        }}
                    >
                        🔍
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

            {/* Styles pour les noms de rues le long des chemins */}
            <style>{`
                /* Style pour le texte le long des chemins SVG */
                .leaflet-overlay-pane svg path[stroke] + text {
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
                    font-weight: bold;
                    text-shadow: 1px 1px 1px rgba(255,255,255,0.8), -1px -1px 1px rgba(255,255,255,0.8);
                    letter-spacing: 0.3px;
                    pointer-events: none;
                }
                
                /* Masquer temporairement durant les animations de zoom */
                .leaflet-zoom-anim .leaflet-overlay-pane svg text {
                    opacity: 0.3;
                    transition: opacity 0.2s ease;
                }
                
                /* Améliorer la lisibilité */
                .leaflet-overlay-pane svg text {
                    paint-order: stroke fill;
                    stroke: rgba(255,255,255,0.9);
                    stroke-width: 3px;
                    stroke-linejoin: round;
                    stroke-linecap: round;
                }
            `}</style>
        </div>
    );
}