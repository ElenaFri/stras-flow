import { useEffect, useRef, useState } from "react";
import type { FeatureCollection, Geometry, GeoJsonProperties } from "geojson";
import osmtogeojson from "osmtogeojson";
import { SearchBar } from "~/components/map/SearchBar";
import { POIModal as POIModalComponent } from "~/components/map/POIModal";
import { EquipmentModal as EquipmentModalComponent } from "~/components/map/EquipmentModal";
import { ConfirmationPopup } from "~/components/map/ConfirmationPopup";
import { ExportButton } from "~/components/map/ExportButton";
import { ExportPDFEquipmentButton } from "~/components/map/ExportPDFEquipmentButton";
import type { Equipment, BackendEquipment, POIModal, EquipmentModal, EquipmentType, FrontendEquipmentType, POI } from "~/components/map/types";
import { API_BASE_URL } from "~/components/map/constants";
import { simpleMultiWordMatch } from "~/components/map/utils/searchHelpers";
import { findNearestAddress } from "~/components/map/utils/reverseGeocoding";

export function meta() {
    return [
        { title: "Stras' Flow" },
        { name: "description", content: "Planification d'événements à Strasbourg" },
    ];
}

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
    // const [useLocalTiles, setUseLocalTiles] = useState(true); // Toujours utiliser les tuiles locales - non utilisé
    const searchMarkersRef = useRef<any[]>([]); // Marqueurs de recherche (plusieurs)
    const tileLayerRef = useRef<any>(null); // Référence pour la couche de tuiles
    const localDatabase = useRef<any[]>([]); // Base de données locale créée depuis le fichier OSM
    const osmFeaturesRef = useRef<any[]>([]); // Features OSM complètes pour le reverse geocoding
    const leafletRef = useRef<any>(null); // Cache Leaflet pour éviter les imports multiples

    // États pour la gestion des équipements
    const [, setEquipments] = useState<BackendEquipment[]>([]);
    const [equipmentTypes, setEquipmentTypes] = useState<FrontendEquipmentType[]>([]);

    // Workflow: 1) Créer POI, 2) Ajouter équipements
    const [currentPOI, setCurrentPOI] = useState<POI | null>(null); // POI en cours de création
    const [poiModal, setPOIModal] = useState<POIModal>({
        isOpen: false,
        coordinates: null,
        name: "",
        address: "",
        comment: ""
    });
    const [equipmentModal, setEquipmentModal] = useState<EquipmentModal>({
        isOpen: false,
        coordinates: null,
        type: "",
        quantity: 1,
        isWaitingForCoordinates: false
    });
    const [showConfirmationPopup, setShowConfirmationPopup] = useState(false);
    const [isPlacementMode, setIsPlacementMode] = useState(false); // Mode placement activé/désactivé
    const equipmentMarkersRef = useRef<any[]>([]); // Marqueurs d'équipements
    const currentPOIMarkerRef = useRef<any>(null); // Marqueur du POI en cours
    const poiMarkersRef = useRef<any[]>([]); // Marqueurs de tous les POIs enregistrés
    // Refs pour éviter les problèmes de closure
    const isPlacementModeRef = useRef<boolean>(isPlacementMode);
    const equipmentModalRef = useRef<EquipmentModal>(equipmentModal);
    const currentPOIRef = useRef<POI | null>(currentPOI);

    useEffect(() => {
        async function initMap() {
            try {
                // Importer dynamiquement Leaflet une seule fois
                if (!leafletRef.current) {
                    const L = await import("leaflet");
                    await import("leaflet/dist/leaflet.css");
                    leafletRef.current = L;
                }
                const L = leafletRef.current;

                // Créer la carte sans les contrôles de zoom
                const map = L.map(mapRef.current!, { zoomControl: false }).setView([48.6120, 7.7885], 15);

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

                // Ajouter un gestionnaire de clic sur la carte pour workflow POI + équipements
                // Utiliser la ref isPlacementModeRef pour éviter le problème de closure
                map.on('click', async (e: any) => {
                    // Ne rien faire si le mode placement est désactivé
                    if (!isPlacementModeRef.current) return;

                    const { lat, lng } = e.latlng;
                    const L = leafletRef.current;

                    // Utiliser les refs pour accéder aux valeurs à jour
                    const currentEquipmentModal = equipmentModalRef.current;
                    const currentPoi = currentPOIRef.current;

                    // Workflow :
                    // 1. Si modal équipement attend des coordonnées, définir les coordonnées et réafficher le modal
                    // 2. Sinon, créer un POI immédiatement

                    if (currentEquipmentModal.isOpen && currentEquipmentModal.isWaitingForCoordinates) {
                        // Définir les coordonnées et réafficher le modal
                        setEquipmentModal(prev => ({
                            ...prev,
                            coordinates: [lng, lat],
                            isWaitingForCoordinates: false
                        }));
                    } else if (!currentEquipmentModal.isOpen && !currentPoi) {
                        // Créer un nouveau POI immédiatement
                        const nearestAddress = findNearestAddress(lat, lng, osmFeaturesRef.current);

                        // Ouvrir le modal pour saisir le nom
                        setPOIModal({
                            isOpen: true,
                            coordinates: [lng, lat],
                            name: "",
                            address: nearestAddress || "",
                            comment: ""
                        });
                    }
                });                // Désactiver les interactions de la carte sur la zone de recherche
                const searchContainer = document.querySelector('.search-container') as HTMLElement;
                if (searchContainer) {
                    L.DomEvent.disableClickPropagation(searchContainer);
                    L.DomEvent.disableScrollPropagation(searchContainer);
                }

                setMapInstance(map);
                setLoading(false);

                // Ajouter les contrôles de zoom après le chargement
                L.control.zoom({ position: 'topleft' }).addTo(map);

                // Charger tous les POIs existants
                loadAllPOIs(map);
            } catch (err) {
                console.error("Erreur lors du chargement de la carte:", err);
                setLoading(false);
            }
        }

        initMap();
    }, []);

    // Synchroniser les refs avec les états
    useEffect(() => {
        isPlacementModeRef.current = isPlacementMode;
    }, [isPlacementMode]);

    useEffect(() => {
        equipmentModalRef.current = equipmentModal;
    }, [equipmentModal]);

    useEffect(() => {
        currentPOIRef.current = currentPOI;
    }, [currentPOI]);

    // Fonction pour charger et afficher tous les POIs enregistrés
    const loadAllPOIs = async (map: any) => {
        try {
            const L = leafletRef.current;
            const response = await fetch(`${API_BASE_URL}/points`);
            if (!response.ok) return;

            const pois = await response.json();

            // Supprimer les anciens marqueurs POI
            poiMarkersRef.current.forEach(marker => marker.remove());
            poiMarkersRef.current = [];

            // Créer un marqueur pour chaque POI
            pois.forEach((poi: any) => {
                const poiMarker = L.marker([poi.lat, poi.lon], {
                    icon: L.divIcon({
                        className: 'poi-marker-permanent',
                        html: `<div style="
                            background: #D8B51E;
                            border-radius: 50%;
                            width: 24px;
                            height: 24px;
                            border: 3px solid white;
                            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                            cursor: pointer;
                        "></div>`,
                        iconSize: [24, 24],
                        iconAnchor: [12, 12]
                    })
                }).addTo(map).bindTooltip(`${poi.name} (${poi.equipments?.length || 0} équip.)`, { permanent: false, direction: 'top', className: 'poi-tooltip' });

                // Rendre le POI cliquable pour ajouter des équipements
                poiMarker.on('click', (e: any) => {
                    L.DomEvent.stopPropagation(e);

                    const poiData: POI = {
                        id: poi.id,
                        name: poi.name,
                        address: poi.address,
                        lat: poi.lat,
                        lon: poi.lon
                    };
                    setCurrentPOI(poiData);

                    // Calculer la position du POI à l'écran
                    const point = map.latLngToContainerPoint([poi.lat, poi.lon]);

                    setEquipmentModal({
                        isOpen: true,
                        coordinates: null,
                        type: "",
                        quantity: 1,
                        isWaitingForCoordinates: false,
                        poiScreenPosition: point ? { x: point.x, y: point.y } : undefined
                    });
                });

                poiMarkersRef.current.push(poiMarker);
            });
        } catch (error) {
            console.error('Erreur lors du chargement des POIs:', error);
        }
    };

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

            // Stocker les features OSM pour le reverse geocoding
            osmFeaturesRef.current = geojson.features;

            // Créer la base de données locale pour la recherche
            console.log("Création de la base de données locale de recherche...");
            const searchDatabase: any[] = [];

            geojson.features.forEach((feature: any) => {
                const props = feature.properties || {};
                const tags = props.tags || {};
                const name = props.name || tags.name;

                // Accepter plus de types de lieux et même ceux sans nom mais avec des tags intéressants
                const hasInterestingTags = tags.amenity || tags.shop || tags.tourism || tags.leisure ||
                    tags.place || tags.building || tags.highway || tags.landuse || tags.natural ||
                    tags.office || tags.craft || tags.historic || tags.railway || tags.public_transport;

                // Inclure les rues nommées même sans autres tags, et tous les POI avec nom
                if ((name && hasInterestingTags) ||
                    (!name && (tags.amenity || tags.shop || tags.tourism || tags.leisure || tags.place)) ||
                    (name && tags.highway)) { // Ajouter toutes les rues nommées

                    let lat, lon;

                    // Calculer les coordonnées selon le type de géométrie avec plus de précision
                    if (feature.geometry.type === 'Point') {
                        [lon, lat] = feature.geometry.coordinates;
                    } else if (feature.geometry.type === 'Polygon') {
                        // Centre du polygone - utiliser le centroïde plus précis
                        const coords = feature.geometry.coordinates[0];
                        if (coords && coords.length > 0) {
                            let sumLat = 0, sumLon = 0;
                            const validCoords = coords.slice(0, -1); // Enlever le dernier point qui duplique le premier
                            for (const coord of validCoords) {
                                sumLon += coord[0];
                                sumLat += coord[1];
                            }
                            lon = sumLon / validCoords.length;
                            lat = sumLat / validCoords.length;
                        }
                    } else if (feature.geometry.type === 'LineString') {
                        // Point central de la ligne
                        const coords = feature.geometry.coordinates;
                        const midIndex = Math.floor(coords.length / 2);
                        [lon, lat] = coords[midIndex];
                    } else if (feature.geometry.type === 'MultiPolygon') {
                        // Prendre le premier polygone du multipolygon
                        const coords = feature.geometry.coordinates[0][0];
                        if (coords && coords.length > 0) {
                            let sumLat = 0, sumLon = 0;
                            const validCoords = coords.slice(0, -1);
                            for (const coord of validCoords) {
                                sumLon += coord[0];
                                sumLat += coord[1];
                            }
                            lon = sumLon / validCoords.length;
                            lat = sumLat / validCoords.length;
                        }
                    }

                    if (lat && lon) {
                        // Créer un nom de fallback si pas de nom explicite
                        const displayName = name ||
                            tags.amenity || tags.shop || tags.tourism || tags.leisure ||
                            tags.place || tags.building || tags.landuse || 'Lieu sans nom';

                        // Extraction d'adresse améliorée avec plus de tags OSM
                        const houseNumber = tags['addr:housenumber'] || tags.housenumber || '';
                        const street = tags['addr:street'] || tags.street || tags['addr:full'] || '';
                        const city = tags['addr:city'] || tags.city || tags['addr:place'] || 'Strasbourg';
                        const postcode = tags['addr:postcode'] || tags.postcode || '67000';

                        // Si pas d'adresse directe, essayer d'utiliser le nom de la rue parent (pour les POI sur une rue)
                        let finalStreet = street;
                        if (!finalStreet && tags.highway) {
                            finalStreet = displayName; // Pour les rues elles-mêmes
                        }

                        console.log(`Lieu: ${displayName} - House: ${houseNumber} - Street: ${finalStreet} - City: ${city}`);

                        searchDatabase.push({
                            name: displayName,
                            originalName: name || '',
                            lat: lat,
                            lon: lon,
                            type: tags.amenity || tags.shop || tags.tourism || tags.leisure ||
                                tags.place || tags.landuse || tags.building || tags.highway || 'other',
                            address: finalStreet,
                            houseNumber: houseNumber,
                            city: city,
                            postcode: postcode,
                            tags: Object.keys(tags).map(key => `${key}:${tags[key]}`).join(' '), // Tags plus détaillés
                            rawTags: tags // Garder les tags originaux pour debug
                        });
                    }
                }
            });

            // Stocker la base de données locale
            localDatabase.current = searchDatabase;
            console.log(`Base de données locale créée avec ${searchDatabase.length} lieux de recherche`);

            // Debug: afficher quelques exemples avec plus de détails
            console.log("=== EXEMPLES DE LIEUX EXTRAITS ===");
            searchDatabase.slice(0, 10).forEach((item, index) => {
                console.log(`${index + 1}. ${item.name}`);
                console.log(`   Type: ${item.type}`);
                console.log(`   Coordonnées: ${item.lat.toFixed(6)}, ${item.lon.toFixed(6)}`);
                console.log(`   Adresse complète: ${item.houseNumber} ${item.address}, ${item.postcode} ${item.city}`);
                console.log(`   Tags OSM bruts:`, item.rawTags);
                console.log('---');
            });

            // Filtrer les données pour l'affichage sur la carte (comme avant)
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
            const L = leafletRef.current;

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
                        const popupContent = `<strong>${tags.name}</strong><br>Bâtiment: ${tags.building}`;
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

    // Fonction de recherche - un seul résultat
    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchTerm.trim() || !mapInstance) return;

        try {
            // Supprimer le marqueur précédent s'il existe
            searchMarkersRef.current.forEach((marker: any) => {
                mapInstance.removeLayer(marker);
            });
            searchMarkersRef.current = [];

            // Recherche simple dans la base de données locale
            const searchTermLower = searchTerm.toLowerCase();
            console.log("=== DÉMARRAGE RECHERCHE SIMPLE MULTI-MOTS ===");
            console.log("Terme recherché:", searchTermLower);
            console.log("Base de données:", localDatabase.current.length, "lieux");

            // Calcul des scores simples pour tous les lieux
            const candidates = localDatabase.current.map((place: any) => {
                const placeName = place.name || '';
                const placeType = place.type || '';
                const placeAddress = place.address || '';
                const placeCity = place.city || '';

                // Tests de correspondance simple sur différents champs
                const nameMatch = simpleMultiWordMatch(searchTermLower, [placeName]);
                const typeMatch = simpleMultiWordMatch(searchTermLower, [placeType]);
                const addressMatch = simpleMultiWordMatch(searchTermLower, [placeAddress]);
                const cityMatch = simpleMultiWordMatch(searchTermLower, [placeCity]);

                // Recherche dans l'adresse complète (nom + adresse + ville)
                const fullInfoMatch = simpleMultiWordMatch(searchTermLower, [placeName, placeAddress, placeCity]);

                // Recherche spéciale pour "nom + rue" (ex: "jean rue" trouvera "rue Jean Jaurès")
                const nameAddressMatch = simpleMultiWordMatch(searchTermLower, [placeName, placeAddress]);

                // Calcul du score global avec priorités simples
                let maxScore = 0;
                let matchType = '';

                if (nameMatch.match && nameMatch.score > maxScore) {
                    maxScore = nameMatch.score;
                    matchType = 'nom';
                }
                if (fullInfoMatch.match && fullInfoMatch.score * 0.95 > maxScore) {
                    maxScore = fullInfoMatch.score * 0.95;
                    matchType = 'informations complètes';
                }
                if (nameAddressMatch.match && nameAddressMatch.score * 0.9 > maxScore) {
                    maxScore = nameAddressMatch.score * 0.9;
                    matchType = 'nom + adresse';
                }
                if (addressMatch.match && addressMatch.score * 0.8 > maxScore) {
                    maxScore = addressMatch.score * 0.8;
                    matchType = 'adresse';
                }
                if (typeMatch.match && typeMatch.score * 0.7 > maxScore) {
                    maxScore = typeMatch.score * 0.7;
                    matchType = 'type';
                }
                if (cityMatch.match && cityMatch.score * 0.5 > maxScore) {
                    maxScore = cityMatch.score * 0.5;
                    matchType = 'ville';
                }

                return {
                    place: place,
                    score: maxScore,
                    matchType: matchType,
                    isMatch: maxScore > 0
                };
            }).filter(candidate => candidate.isMatch)
                .sort((a, b) => b.score - a.score); // Trier par score décroissant

            console.log("=== RÉSULTATS RECHERCHE SIMPLE ===");
            console.log(`${candidates.length} correspondances trouvées`);

            // Afficher les 10 premiers résultats pour debug
            candidates.slice(0, 10).forEach((candidate, index) => {
                console.log(`${index + 1}. ${candidate.place.name} (${candidate.matchType}) - Score: ${candidate.score.toFixed(3)}`);
            });

            // Afficher seulement le meilleur résultat
            if (candidates.length > 0) {
                const bestCandidate = candidates[0]; // Prendre le meilleur score
                console.log(`Meilleur résultat: ${bestCandidate.place.name} (${bestCandidate.matchType}) - Score: ${bestCandidate.score.toFixed(3)}`);

                const L = leafletRef.current;

                // Créer l'icône violette
                const purpleIcon = new L.Icon({
                    iconUrl: `data:image/svg+xml;base64,${btoa(`
                        <svg width="35" height="57" viewBox="0 0 35 57" xmlns="http://www.w3.org/2000/svg">
                            <path d="M17.5 0C7.8 0 0 7.8 0 17.5c0 9.6 17.5 39.5 17.5 39.5s17.5-29.9 17.5-39.5C35 7.8 27.2 0 17.5 0z" fill="#8A33A6"/>
                            <circle cx="17.5" cy="17.5" r="7" fill="white"/>
                        </svg>
                    `)}`,
                    shadowUrl: `data:image/svg+xml;base64,${btoa(`
                        <svg width="50" height="50" viewBox="0 0 50 50" xmlns="http://www.w3.org/2000/svg">
                            <ellipse cx="25" cy="45" rx="15" ry="5" fill="rgba(0,0,0,0.3)"/>
                        </svg>
                    `)}`,
                    iconSize: [35, 57],
                    iconAnchor: [17, 57],
                    popupAnchor: [1, -50],
                    shadowSize: [50, 50]
                });

                // Fonction pour créer une popup avec informations complètes
                const formatAddress = (foundPlace: any) => {
                    const name = foundPlace.name || 'Lieu inconnu';
                    let popupContent = `<strong>${name}</strong>`;

                    // Nom original s'il diffère du nom affiché
                    if (foundPlace.originalName && foundPlace.originalName !== foundPlace.name && foundPlace.originalName.trim()) {
                        popupContent += `<br><small>Nom original: ${foundPlace.originalName}</small>`;
                    }

                    // Adresse complète
                    const addressParts = [];

                    // Numéro + rue
                    if (foundPlace.houseNumber && foundPlace.houseNumber.trim()) {
                        if (foundPlace.address && foundPlace.address.trim()) {
                            addressParts.push(`${foundPlace.houseNumber} ${foundPlace.address}`);
                        } else {
                            addressParts.push(`N° ${foundPlace.houseNumber}`);
                        }
                    } else if (foundPlace.address && foundPlace.address.trim()) {
                        addressParts.push(foundPlace.address);
                    }

                    // Code postal + ville
                    if (foundPlace.postcode && foundPlace.city) {
                        addressParts.push(`${foundPlace.postcode} ${foundPlace.city}`);
                    } else if (foundPlace.city) {
                        addressParts.push(foundPlace.city);
                    } else if (foundPlace.postcode) {
                        addressParts.push(`CP: ${foundPlace.postcode}`);
                    }

                    // Afficher l'adresse
                    if (addressParts.length > 0) {
                        addressParts.forEach(part => {
                            popupContent += `<br>${part}`;
                        });
                    }

                    // Coordonnées GPS
                    const lat = foundPlace.lat ? foundPlace.lat.toFixed(6) : 'N/A';
                    const lon = foundPlace.lon ? foundPlace.lon.toFixed(6) : 'N/A';
                    popupContent += `<br>🌐 <strong>${lat}, ${lon}</strong>`;

                    // Informations techniques supplémentaires
                    if (foundPlace.rawTags) {
                        const interestingTags = [];

                        // Garder seulement le téléphone
                        if (foundPlace.rawTags.phone) interestingTags.push(`Tél: ${foundPlace.rawTags.phone}`);

                        if (interestingTags.length > 0) {
                            popupContent += `<br><hr style="margin:5px 0;"><small>`;
                            interestingTags.forEach((tag: string) => {
                                popupContent += `<br>• ${tag}`;
                            });
                            popupContent += `</small>`;
                        }
                    }

                    return popupContent;
                };

                // Créer un seul marqueur pour le meilleur résultat
                const foundPlace = bestCandidate.place;
                const lat = foundPlace.lat;
                const lon = foundPlace.lon;

                const marker = L.marker([lat, lon], { icon: purpleIcon })
                    .addTo(mapInstance)
                    .bindPopup(formatAddress(foundPlace));

                // Stocker le marqueur
                searchMarkersRef.current.push(marker);

                // Centrer la carte sur le résultat
                mapInstance.setView([lat, lon], 15);

                console.log("1 marqueur ajouté à la carte (meilleur résultat)");
            } else {
                console.log("=== AUCUN RÉSULTAT TROUVÉ ===");
                console.log("Terme recherché:", searchTermLower);

                // Afficher quelques exemples pour aider au debug
                console.log("=== SUGGESTIONS POSSIBLES ===");
                const suggestions = localDatabase.current
                    .filter((place: any) => place.address || place.name)
                    .slice(0, 10)
                    .map((place: any) => ({
                        nom: place.name,
                        adresse: `${place.houseNumber} ${place.address}`.trim(),
                        ville: place.city,
                        type: place.type
                    }));
                console.table(suggestions);

                alert("Aucun résultat trouvé. Essayez avec des mots-clés simples comme 'pharmacie', 'jean rue', ou 'église'.");
            }

        } catch (error) {
            console.error("Erreur lors de la recherche:", error);
            alert("Erreur lors de la recherche");
        }
    };

    // Fonctions de gestion des équipements

    // Charger les types d'équipements depuis l'API
    const loadEquipmentTypes = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/types`);
            if (response.ok) {
                const types: EquipmentType[] = await response.json();
                const frontendTypes: FrontendEquipmentType[] = types.map(t => ({
                    value: t.name.toLowerCase().replace(/\s+/g, '_').replace(/['éèê]/g, 'e'),
                    label: t.name,
                    backendId: t.id,
                    backendName: t.name
                }));
                setEquipmentTypes(frontendTypes);

                // Définir le type par défaut si le modal n'a pas encore de type
                if (!equipmentModal.type && frontendTypes.length > 0) {
                    setEquipmentModal(prev => ({ ...prev, type: frontendTypes[0].value }));
                }
            }
        } catch (error) {
            console.error("Erreur lors du chargement des types d'équipements:", error);
        }
    };

    // Mapper un équipement backend vers le format frontend
    const mapBackendToFrontend = (be: BackendEquipment): Equipment => {
        const typeMapping = equipmentTypes.find(t => t.backendName === be.type?.name);
        return {
            id: be.id.toString(),
            name: be.type?.name || "Équipement",
            type: typeMapping?.value || (equipmentTypes[0]?.value || ""),
            quantity: be.quantity,
            coordinates: [be.lon, be.lat],
            timestamp: be.createdAt
        };
    };

    // Charger les équipements depuis l'API
    const loadEquipments = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/equipments`);
            if (response.ok) {
                const data: BackendEquipment[] = await response.json();
                const frontendEquipments = data.map(mapBackendToFrontend);
                setEquipments(frontendEquipments);

                // Afficher les marqueurs sur la carte
                if (mapInstance) {
                    const L = leafletRef.current;

                    // Effacer les anciens marqueurs
                    equipmentMarkersRef.current.forEach(marker => marker.remove());
                    equipmentMarkersRef.current = [];

                    // Regrouper les équipements par position et type
                    const grouped = new Map<string, { equipment: Equipment[], totalQuantity: number }>();
                    frontendEquipments.forEach(equipment => {
                        const key = `${equipment.coordinates[0].toFixed(6)}_${equipment.coordinates[1].toFixed(6)}_${equipment.type}`;
                        if (!grouped.has(key)) {
                            grouped.set(key, { equipment: [], totalQuantity: 0 });
                        }
                        const group = grouped.get(key)!;
                        group.equipment.push(equipment);
                        group.totalQuantity += equipment.quantity;
                    });

                    // Créer les marqueurs regroupés
                    grouped.forEach((group, _key) => {
                        const firstEquipment = group.equipment[0];
                        const equipmentLabel = equipmentTypes.find(t => t.value === firstEquipment.type)?.label || firstEquipment.name;

                        const marker = L.marker([firstEquipment.coordinates[1], firstEquipment.coordinates[0]], {
                            icon: L.divIcon({
                                className: 'equipment-marker',
                                html: `<div style="
                                    background: #8A33A6;
                                    color: white;
                                    border-radius: 4px;
                                    padding: 6px 12px;
                                    display: flex;
                                    align-items: center;
                                    justify-content: center;
                                    font-weight: bold;
                                    font-size: 12px;
                                    border: 2px solid white;
                                    box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                                    white-space: nowrap;
                                ">${equipmentLabel} - ${group.totalQuantity}</div>`,
                                iconSize: undefined,
                                iconAnchor: [0, 0]
                            })
                        });

                        // Popup avec détails de tous les équipements du groupe
                        const popupContent = `
                            <div style="min-width: 280px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;">
                                <div style="background: linear-gradient(135deg, #8A33A6 0%, #9B4AB8 100%); color: white; padding: 16px; margin: -12px -12px 16px -12px; border-radius: 8px 8px 0 0;">
                                    <h3 style="margin: 0 0 8px 0; font-size: 18px; font-weight: 600;">${equipmentLabel}</h3>
                                    <div style="display: flex; align-items: center; gap: 8px; font-size: 14px; opacity: 0.95;">
                                        <span style="background: rgba(255,255,255,0.2); padding: 4px 10px; border-radius: 12px; font-weight: 600;">
                                            📦 ${group.totalQuantity} unité${group.totalQuantity > 1 ? 's' : ''}
                                        </span>
                                    </div>
                                </div>
                                
                                <div style="margin-bottom: 12px;">
                                    <p style="margin: 0 0 8px 0; font-size: 12px; font-weight: 600; color: #666; text-transform: uppercase; letter-spacing: 0.5px;">
                                        📍 Localisation
                                    </p>
                                    <div style="background: #f8f9fa; padding: 8px 12px; border-radius: 6px; font-size: 12px; color: #555;">
                                        <div style="margin-bottom: 4px;">
                                            <strong>Latitude:</strong> ${firstEquipment.coordinates[1].toFixed(6)}
                                        </div>
                                        <div>
                                            <strong>Longitude:</strong> ${firstEquipment.coordinates[0].toFixed(6)}
                                        </div>
                                    </div>
                                </div>
                                
                                ${group.equipment.length > 1 ? `
                                    <div style="border-top: 2px solid #e9ecef; padding-top: 12px;">
                                        <p style="margin: 0 0 10px 0; font-size: 12px; font-weight: 600; color: #666; text-transform: uppercase; letter-spacing: 0.5px;">
                                            📋 Historique des placements (${group.equipment.length})
                                        </p>
                                        <div style="max-height: 200px; overflow-y: auto; padding-right: 4px;">
                                            ${group.equipment.map((eq, index) => `
                                                <div style="margin-bottom: 8px; padding: 10px; background: ${index % 2 === 0 ? '#f8f9fa' : '#ffffff'}; border-radius: 6px; border-left: 3px solid #8A33A6;">
                                                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                                                        <span style="font-weight: 600; color: #8A33A6; font-size: 13px;">
                                                            ${eq.quantity} unité${eq.quantity > 1 ? 's' : ''}
                                                        </span>
                                                        <span style="background: #e9ecef; padding: 2px 8px; border-radius: 10px; font-size: 11px; color: #666;">
                                                            #${eq.id}
                                                        </span>
                                                    </div>
                                                    <div style="font-size: 11px; color: #666;">
                                                        🕐 ${new Date(eq.timestamp).toLocaleDateString('fr-FR', {
                            day: '2-digit',
                            month: 'long',
                            year: 'numeric'
                        })} à ${new Date(eq.timestamp).toLocaleTimeString('fr-FR', {
                            hour: '2-digit',
                            minute: '2-digit'
                        })}
                                                    </div>
                                                    ${eq.name && eq.name !== equipmentLabel ? `
                                                        <div style="font-size: 11px; color: #888; margin-top: 4px; font-style: italic;">
                                                            📝 ${eq.name}
                                                        </div>
                                                    ` : ''}
                                                </div>
                                            `).join('')}
                                        </div>
                                    </div>
                                ` : `
                                    <div style="border-top: 2px solid #e9ecef; padding-top: 12px;">
                                        <p style="margin: 0 0 8px 0; font-size: 12px; font-weight: 600; color: #666; text-transform: uppercase; letter-spacing: 0.5px;">
                                            🕐 Date de placement
                                        </p>
                                        <div style="background: #f8f9fa; padding: 10px 12px; border-radius: 6px; font-size: 12px; color: #555;">
                                            ${new Date(firstEquipment.timestamp).toLocaleDateString('fr-FR', {
                            weekday: 'long',
                            day: '2-digit',
                            month: 'long',
                            year: 'numeric'
                        })} à ${new Date(firstEquipment.timestamp).toLocaleTimeString('fr-FR', {
                            hour: '2-digit',
                            minute: '2-digit'
                        })}
                                        </div>
                                    </div>
                                `}
                            </div>
                        `;

                        marker.bindPopup(popupContent);
                        marker.addTo(mapInstance);
                        equipmentMarkersRef.current.push(marker);
                    });
                }
            }
        } catch (error) {
            console.error("Erreur lors du chargement des équipements:", error);
        }
    };

    // Charger les types d'équipements au démarrage
    useEffect(() => {
        loadEquipmentTypes();
    }, []);

    // Charger les équipements au démarrage de la carte et quand les types sont chargés
    useEffect(() => {
        if (mapInstance && equipmentTypes.length > 0) {
            loadEquipments();
        }
    }, [mapInstance, equipmentTypes]);

    // === Workflow Étape 1 : Créer le POI ===
    const handlePOISubmit = async () => {
        if (!poiModal.coordinates || !poiModal.name.trim()) return;

        try {
            const poiData: any = {
                name: poiModal.name,
                lat: poiModal.coordinates[1],
                lon: poiModal.coordinates[0],
                photos: [],
                orderIndex: 1,
            };

            // Ajouter l'adresse si elle existe
            if (poiModal.address && poiModal.address.trim()) {
                poiData.address = poiModal.address;
            }

            // Ajouter le commentaire si il existe
            if (poiModal.comment && poiModal.comment.trim()) {
                poiData.comment = poiModal.comment;
            }

            const response = await fetch(`${API_BASE_URL}/points`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(poiData),
            });

            if (response.ok) {
                const poiCreated = await response.json();
                const poi: POI = {
                    id: poiCreated.id,
                    name: poiCreated.name,
                    address: poiCreated.address,
                    lat: poiCreated.lat,
                    lon: poiCreated.lon
                };
                setCurrentPOI(poi);

                // Fermer le modal POI
                setPOIModal({
                    isOpen: false,
                    coordinates: null,
                    name: "",
                    address: "",
                    comment: ""
                });

                // Créer un marqueur jaune rond sans emoji
                const L = leafletRef.current;
                const poiMarker = L.marker([poi.lat, poi.lon], {
                    icon: L.divIcon({
                        className: 'poi-marker-permanent',
                        html: `<div style="
                            background: #D8B51E;
                            border-radius: 50%;
                            width: 24px;
                            height: 24px;
                            border: 3px solid white;
                            box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                            cursor: pointer;
                        "></div>`,
                        iconSize: [24, 24],
                        iconAnchor: [12, 12]
                    })
                }).addTo(mapInstance).bindTooltip(`${poi.name} (0 équip.)`, { permanent: false, direction: 'top', className: 'poi-tooltip' });

                // Cliquer sur le marqueur ouvre le modal d'équipement (sans coordonnées)
                poiMarker.on('click', (e: any) => {
                    // Empêcher la propagation pour ne pas déclencher le clic sur la carte
                    L.DomEvent.stopPropagation(e);

                    // Calculer la position du POI à l'écran
                    const point = mapInstance.latLngToContainerPoint([poi.lat, poi.lon]);
                    console.log('POI clicked, position:', point, 'mapInstance:', mapInstance);

                    setEquipmentModal({
                        isOpen: true,
                        coordinates: null, // Pas de coordonnées, l'utilisateur doit cliquer sur la carte
                        type: "",
                        quantity: 1,
                        poiScreenPosition: point ? { x: point.x, y: point.y } : undefined
                    });
                });

                currentPOIMarkerRef.current = poiMarker;

                console.log('POI créé:', poi);
            } else {
                const errorText = await response.text();
                console.error('Erreur lors de la création du POI:', errorText);
                alert('Erreur lors de la création du point d\'intérêt');
            }
        } catch (error) {
            console.error('Erreur lors de la création du POI:', error);
            alert('Erreur lors de la création du point d\'intérêt');
        }
    };

    const handlePOICancel = () => {
        setPOIModal({
            isOpen: false,
            coordinates: null,
            name: "",
            address: "",
            comment: ""
        });

        // Désactiver le mode placement
        setIsPlacementMode(false);
        isPlacementModeRef.current = false;

        // Réinitialiser le curseur
        if (mapInstance) {
            const container = mapInstance.getContainer();
            container.style.cursor = '';
        }
    };

    // === Workflow Étape 2 : Ajouter des équipements ===
    const saveEquipment = async () => {
        if (!equipmentModal.coordinates || !equipmentModal.type || !currentPOI) return;

        try {
            // Trouver le type correspondant
            const equipmentType = equipmentTypes.find(t => t.value === equipmentModal.type);
            if (!equipmentType) {
                throw new Error("Type d'équipement inconnu");
            }

            const backendData: any = {
                typeName: equipmentType.backendName,
                quantity: equipmentModal.quantity,
                lat: equipmentModal.coordinates[1],
                lon: equipmentModal.coordinates[0],
                poiId: currentPOI.id
            };

            // Sauvegarder via l'API backend
            const response = await fetch(`${API_BASE_URL}/equipments`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(backendData),
            });

            if (response.ok) {
                const result = await response.json();
                const newEquipment = mapBackendToFrontend(result);
                setEquipments(prev => [...prev, newEquipment]);
                console.log('Équipement sauvegardé:', result);

                // Recharger les équipements pour mettre à jour l'affichage
                await loadEquipments();
            } else {
                const errorText = await response.text();
                console.error('Erreur lors de la sauvegarde:', errorText);
                alert('Erreur lors de l\'ajout de l\'équipement');
            }
        } catch (error) {
            console.error('Erreur lors de la sauvegarde:', error);
            alert('Erreur lors de l\'ajout de l\'équipement');
        }
    };

    // Handler pour sauvegarder un équipement et afficher le popup
    const handleEquipmentSubmit = async () => {
        await saveEquipment();

        // Fermer le modal d'équipement
        setEquipmentModal({
            isOpen: false,
            coordinates: null,
            type: "",
            quantity: 1,
            isWaitingForCoordinates: false
        });

        // Afficher le popup de confirmation
        setShowConfirmationPopup(true);
    };

    // Handler pour le bouton "Ajouter un autre" du popup
    const handleConfirmAddAnother = () => {
        setShowConfirmationPopup(false);
        // Réouvrir le modal d'équipement sans coordonnées
        setEquipmentModal({
            isOpen: true,
            coordinates: null,
            type: "",
            quantity: 1,
            isWaitingForCoordinates: false
        });
    };

    // Handler pour le bouton "Terminer" du popup
    const handleConfirmFinish = () => {
        setShowConfirmationPopup(false);

        // Garder le marqueur du POI affiché (ne pas le retirer)
        if (currentPOIMarkerRef.current) {
            poiMarkersRef.current.push(currentPOIMarkerRef.current);
            currentPOIMarkerRef.current = null;
        }

        // Réinitialiser le POI courant
        setCurrentPOI(null);

        // Désactiver le mode placement
        setIsPlacementMode(false);
        isPlacementModeRef.current = false;
        if (mapInstance) {
            const container = mapInstance.getContainer();
            container.style.cursor = '';
        }
    };

    // Handler pour demander des coordonnées (quand on clique sur le champ)
    const handleRequestCoordinates = () => {
        setEquipmentModal(prev => ({
            ...prev,
            isWaitingForCoordinates: true
        }));

        // Activer automatiquement le mode placement
        if (!isPlacementMode) {
            setIsPlacementMode(true);
            isPlacementModeRef.current = true;
            if (mapInstance) {
                const container = mapInstance.getContainer();
                container.style.cursor = 'crosshair';
            }
        }
    };

    const handleEquipmentCancel = () => {
        setEquipmentModal({
            isOpen: false,
            coordinates: null,
            type: "",
            quantity: 1,
            isWaitingForCoordinates: false
        });

        // Réinitialiser le POI courant pour permettre d'en sélectionner un autre
        setCurrentPOI(null);

        // Désactiver le mode placement
        setIsPlacementMode(false);
        isPlacementModeRef.current = false;

        // Réinitialiser le curseur
        if (mapInstance) {
            const container = mapInstance.getContainer();
            container.style.cursor = '';
        }
    };

    const togglePlacementMode = () => {
        setIsPlacementMode(prev => {
            const next = !prev;
            // Mettre à jour la ref pour que le handler de clic voie la nouvelle valeur
            isPlacementModeRef.current = next;
            return next;
        });

        // Changer le curseur de la carte
        if (mapInstance) {
            const container = mapInstance.getContainer();
            if (!isPlacementModeRef.current) {
                // Si on vient de désactiver, enlever le style
                container.style.cursor = '';
            } else {
                container.style.cursor = 'crosshair';
            }
        }
    };

    return (
        <div style={{ height: "100vh", width: "100%", position: "relative" }}>
            {!loading && (
                <SearchBar
                    searchTerm={searchTerm}
                    onSearchChange={setSearchTerm}
                    onSubmit={handleSearch}
                />
            )}

            {/* Bouton de basculement mode placement */}
            {!loading && (
                <div
                    style={{
                        position: "absolute",
                        top: "10px",
                        right: "10px",
                        zIndex: 2000,
                        pointerEvents: "auto"
                    }}
                >
                <button
                    onClick={togglePlacementMode}
                    style={{
                        padding: "10px",
                        background: "#D8B51E",
                        color: "#2E2E2E",
                        border: "none",
                        borderRadius: "50%",
                        cursor: "pointer",
                        fontSize: "36px",
                        fontWeight: "normal",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: "60px",
                        height: "60px",
                        boxShadow: "0 2px 6px rgba(0,0,0,0.3)",
                        transition: "all 0.3s ease",
                        transform: isPlacementMode ? "rotate(45deg)" : "rotate(0deg)"
                    }}
                    title={isPlacementMode ? "Désactiver le mode placement" : "Activer le mode placement"}
                >
                    ➕
                </button>
            </div>
            )}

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

            <div id="map-container" ref={mapRef} style={{ height: "100%", width: "100%" }} />

            {/* Indicateur mode placement */}
            {isPlacementMode && (
                <div style={{
                    position: "absolute",
                    bottom: "20px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    background: "#D8B51E",
                    color: "black",
                    padding: "10px 20px",
                    borderRadius: "20px",
                    boxShadow: "0 2px 10px rgba(0,0,0,0.3)",
                    zIndex: 2000,
                    fontSize: "14px",
                    fontWeight: "bold",
                    display: "flex",
                    alignItems: "center",
                    animation: "pulse 2s infinite"
                }}>
                    {equipmentModal.isWaitingForCoordinates
                        ? "Cliquez sur la carte pour placer l'équipement"
                        : "Cliquez sur la carte pour créer un point d'intérêt"}
                </div>
            )}

            <POIModalComponent
                modal={poiModal}
                onUpdate={setPOIModal}
                onSubmit={handlePOISubmit}
                onCancel={handlePOICancel}
            />

            <EquipmentModalComponent
                modal={equipmentModal}
                equipmentTypes={equipmentTypes}
                poiName={currentPOI?.name || ""}
                onUpdate={setEquipmentModal}
                onSubmit={handleEquipmentSubmit}
                onCancel={handleEquipmentCancel}
                onRequestCoordinates={handleRequestCoordinates}
            />

            <ConfirmationPopup
                isOpen={showConfirmationPopup}
                onAddAnother={handleConfirmAddAnother}
                onFinish={handleConfirmFinish}
            />

            {!loading && (
                <>
                    <ExportPDFEquipmentButton mapInstance={mapInstance} />
                    <ExportButton />
                </>
            )}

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
                
                /* Animation pulse pour l'indicateur de mode placement */
                @keyframes pulse {
                    0%, 100% { opacity: 1; }
                    50% { opacity: 0.7; }
                }
            `}</style>
        </div>
    );
}