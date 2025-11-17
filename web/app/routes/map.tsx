import { useEffect, useRef, useState } from "react";
import type { FeatureCollection, Geometry, GeoJsonProperties } from "geojson";
import osmtogeojson from "osmtogeojson";

const API_BASE_URL = "http://localhost:4000/api";

// Types d'équipements disponibles
const EQUIPMENT_TYPES = [
    { value: "gba", label: "Glissière béton armé (GBA)", backendName: "Glissières béton armé" },
    { value: "bloc_beton", label: "Bloc de béton", backendName: "Blocs de béton" },
    { value: "barriere_heras", label: "Barrière Héras", backendName: "Barrières Héras" },
    { value: "obstacle", label: "Obstacle", backendName: "Obstacles" },
    { value: "engin_blocage", label: "Engin de blocage", backendName: "Engins de blocage" }
];

// Interface pour un équipement placé
interface Equipment {
    id: string;
    name: string;
    type: string;
    quantity: number;
    coordinates: [number, number];
    timestamp: string;
}

// Interface pour les données de l'API backend
interface BackendEquipment {
    id: number;
    typeId: number;
    quantity: number;
    lat: number;
    lon: number;
    createdAt: string;
    type?: {
        id: number;
        name: string;
        description?: string;
    };
}


// Interface pour le modal
interface EquipmentModal {
    isOpen: boolean;
    coordinates: [number, number] | null;
    name: string;
    type: string;
    quantity: number;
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
    const [useLocalTiles, setUseLocalTiles] = useState(true); // Toujours utiliser les tuiles locales
    const searchMarkersRef = useRef<any[]>([]); // Marqueurs de recherche (plusieurs)
    const tileLayerRef = useRef<any>(null); // Référence pour la couche de tuiles
    const localDatabase = useRef<any[]>([]); // Base de données locale créée depuis le fichier OSM

    // États pour la gestion des équipements
    const [equipments, setEquipments] = useState<Equipment[]>([]);
    const [equipmentModal, setEquipmentModal] = useState<EquipmentModal>({
        isOpen: false,
        coordinates: null,
        name: "",
        type: "gba",
        quantity: 1
    });
    const [isPlacementMode, setIsPlacementMode] = useState(false); // Mode placement activé/désactivé
    const equipmentMarkersRef = useRef<any[]>([]); // Marqueurs d'équipements
    // Ref pour éviter la fermeture sur la valeur initiale de isPlacementMode
    const isPlacementModeRef = useRef<boolean>(isPlacementMode);

    // Fonction de recherche simple multi-mots
    const simpleMultiWordMatch = (query: string, textFields: string[]): { match: boolean; score: number } => {
        if (!query) return { match: false, score: 0 };

        const queryTerms = query.toLowerCase().split(/\s+/).filter(term => term.length > 1);
        if (queryTerms.length === 0) return { match: false, score: 0 };

        // Joindre tous les champs de texte
        const fullText = textFields.join(' ').toLowerCase();

        // Vérifier que tous les termes sont présents
        let matchedTerms = 0;
        for (const term of queryTerms) {
            if (fullText.includes(term)) {
                matchedTerms++;
            }
        }

        // Score simple : pourcentage de termes trouvés
        const score = matchedTerms / queryTerms.length;

        // Bonus pour correspondance exacte complète
        if (fullText.includes(query.toLowerCase())) {
            return { match: true, score: 1.0 };
        }

        // Un terme doit correspondre pour considérer que c'est un match
        return {
            match: matchedTerms > 0,
            score: score
        };
    }; useEffect(() => {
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

                // Ajouter un gestionnaire de clic sur la carte pour placer des équipements
                // Utiliser la ref isPlacementModeRef pour éviter le problème de closure
                map.on('click', (e: any) => {
                    // Ne placer un équipement que si le mode placement est activé
                    if (!isPlacementModeRef.current) return;

                    const { lat, lng } = e.latlng;
                    setEquipmentModal({
                        isOpen: true,
                        coordinates: [lng, lat],
                        name: "",
                        type: "gba",
                        quantity: 1
                    });
                });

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
                const placeHouseNumber = place.houseNumber || '';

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

                const L = await import("leaflet");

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

    // Mapper un équipement backend vers le format frontend
    const mapBackendToFrontend = (be: BackendEquipment): Equipment => {
        const typeMapping = EQUIPMENT_TYPES.find(t => t.backendName === be.type?.name);
        return {
            id: be.id.toString(),
            name: be.type?.name || "Équipement",
            type: typeMapping?.value || "gba",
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
                    const L = await import("leaflet");

                    // Effacer les anciens marqueurs
                    equipmentMarkersRef.current.forEach(marker => marker.remove());
                    equipmentMarkersRef.current = [];

                    // Ajouter les nouveaux marqueurs
                    frontendEquipments.forEach(equipment => {
                        const marker = L.marker([equipment.coordinates[1], equipment.coordinates[0]], {
                            icon: L.divIcon({
                                className: 'equipment-marker',
                                html: `<div style="
                                    background: #8A33A6;
                                    color: white;
                                    border-radius: 50%;
                                    width: 30px;
                                    height: 30px;
                                    display: flex;
                                    align-items: center;
                                    justify-content: center;
                                    font-weight: bold;
                                    font-size: 14px;
                                    border: 3px solid white;
                                    box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                                ">${equipment.quantity}</div>`,
                                iconSize: [30, 30],
                                iconAnchor: [15, 15]
                            })
                        });

                        marker.bindPopup(`
                            <div style="min-width: 200px;">
                                <h3 style="margin: 0 0 10px 0; color: #333;">${equipment.name}</h3>
                                <p style="margin: 5px 0;"><strong>Type:</strong> ${EQUIPMENT_TYPES.find(t => t.value === equipment.type)?.label}</p>
                                <p style="margin: 5px 0;"><strong>Quantité:</strong> ${equipment.quantity}</p>
                                <p style="margin: 5px 0; font-size: 12px; color: #666;">
                                    Placé le ${new Date(equipment.timestamp).toLocaleDateString('fr-FR')} à ${new Date(equipment.timestamp).toLocaleTimeString('fr-FR')}
                                </p>
                            </div>
                        `);

                        marker.addTo(mapInstance);
                        equipmentMarkersRef.current.push(marker);
                    });
                }
            }
        } catch (error) {
            console.error("Erreur lors du chargement des équipements:", error);
        }
    };

    // Charger les équipements au démarrage de la carte
    useEffect(() => {
        if (mapInstance) {
            loadEquipments();
        }
    }, [mapInstance]);

    const saveEquipment = async (equipment: Equipment) => {
        try {
            // Trouver le type correspondant
            const equipmentType = EQUIPMENT_TYPES.find(t => t.value === equipment.type);
            if (!equipmentType) {
                throw new Error("Type d'équipement inconnu");
            }
            // Préparer les données pour l'API backend
            let poiId: number | null = null;

            // Si le modal contient un nom de lieu, créer un point d'intérêt d'abord
            try {
                if (equipment.name && equipment.name.trim()) {
                    const poiResp = await fetch(`${API_BASE_URL}/points`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            name: equipment.name,
                            lat: equipment.coordinates[1],
                            lon: equipment.coordinates[0],
                            photos: [],
                            orderIndex: 1,
                        }),
                    });

                    if (poiResp.ok) {
                        const poiCreated = await poiResp.json();
                        poiId = poiCreated.id ?? poiCreated?.data?.id ?? null;
                    } else {
                        console.warn('Impossible de créer le POI, status:', poiResp.status);
                    }
                }
            } catch (err) {
                console.warn('Erreur lors de la création du POI:', err);
            }

            const backendData: any = {
                typeName: equipmentType.backendName,
                quantity: equipment.quantity,
                lat: equipment.coordinates[1],
                lon: equipment.coordinates[0],
            };

            if (poiId) backendData.poiId = poiId;

            // Sauvegarder via l'API backend directement
            const response = await fetch(`${API_BASE_URL}/equipments`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(backendData),
            });

            if (response.ok) {
                const result = await response.json();
                // L'API retourne directement l'équipement créé
                const newEquipment = mapBackendToFrontend(result);
                setEquipments(prev => [...prev, newEquipment]);
                console.log('Équipement sauvegardé dans la base de données:', result);
            } else {
                const errorText = await response.text();
                console.error('Erreur lors de la sauvegarde:', errorText);
            }
        } catch (error) {
            console.error('Erreur lors de la sauvegarde:', error);
        }
    };

    const handleEquipmentSubmit = async () => {
        if (!equipmentModal.coordinates || !equipmentModal.name.trim()) return;

        const L = await import("leaflet");

        const equipment: Equipment = {
            id: Date.now().toString(),
            name: equipmentModal.name,
            type: equipmentModal.type,
            quantity: equipmentModal.quantity,
            coordinates: equipmentModal.coordinates,
            timestamp: new Date().toISOString()
        };

        // Sauvegarder l'équipement
        await saveEquipment(equipment);

        // Ajouter un marqueur sur la carte
        if (mapInstance) {
            const marker = L.marker([equipmentModal.coordinates[1], equipmentModal.coordinates[0]], {
                icon: L.divIcon({
                    className: 'equipment-marker',
                    html: `<div style="
                        background: #8A33A6;
                        color: white;
                        border-radius: 50%;
                        width: 30px;
                        height: 30px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        font-weight: bold;
                        font-size: 14px;
                        border: 3px solid white;
                        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                    ">${equipment.quantity}</div>`,
                    iconSize: [30, 30],
                    iconAnchor: [15, 15]
                })
            });

            marker.bindPopup(`
                <div style="min-width: 200px;">
                    <h3 style="margin: 0 0 10px 0; color: #333;">${equipment.name}</h3>
                    <p style="margin: 5px 0;"><strong>Type:</strong> ${EQUIPMENT_TYPES.find(t => t.value === equipment.type)?.label}</p>
                    <p style="margin: 5px 0;"><strong>Quantité:</strong> ${equipment.quantity}</p>
                    <p style="margin: 5px 0; font-size: 12px; color: #666;">
                        Placé le ${new Date(equipment.timestamp).toLocaleDateString('fr-FR')} à ${new Date(equipment.timestamp).toLocaleTimeString('fr-FR')}
                    </p>
                </div>
            `);

            marker.addTo(mapInstance);
            equipmentMarkersRef.current.push(marker);
        }

        // Fermer le modal
        setEquipmentModal({
            isOpen: false,
            coordinates: null,
            name: "",
            type: "gba",
            quantity: 1
        });

        // Désactiver le mode placement après avoir placé un équipement
        setIsPlacementMode(false);
        // Mettre à jour la ref pour que le handler de clic ne s'active plus
        isPlacementModeRef.current = false;
        if (mapInstance) {
            const container = mapInstance.getContainer();
            container.style.cursor = '';
        }
    };

    const handleEquipmentCancel = () => {
        setEquipmentModal({
            isOpen: false,
            coordinates: null,
            name: "",
            type: "gba",
            quantity: 1
        });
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

    const exportToExcel = async () => {
        try {
            // Récupérer tous les équipements depuis l'API
            const response = await fetch(`${API_BASE_URL}/equipments`);
            if (!response.ok) throw new Error('Erreur lors de la récupération des données');

            const data = await response.json();

            // Créer le contenu CSV
            const headers = ['ID', 'Type', 'Quantité', 'Latitude', 'Longitude', 'Point d\'intérêt', 'Date de création'];
            const rows = data.map((eq: any) => [
                eq.id,
                eq.type?.name || 'N/A',
                eq.quantity,
                eq.lat.toFixed(6),
                eq.lon.toFixed(6),
                eq.pointOfInterest?.name || 'N/A',
                new Date(eq.createdAt).toLocaleDateString('fr-FR')
            ]);

            const csvContent = [
                headers.join(';'),
                ...rows.map(row => row.join(';'))
            ].join('\n');

            // Créer le fichier CSV avec BOM pour Excel
            const BOM = '\uFEFF';
            const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `equipements_${new Date().toISOString().split('T')[0]}.csv`;
            link.click();
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Erreur lors de l\'export:', error);
            alert('Erreur lors de l\'export des données');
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
                        placeholder="Recherche : 'pharmacie', 'jean rue', 'église'..."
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

            {/* Bouton de basculement mode placement */}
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
                        padding: "12px",
                        background: "#D8B51E",
                        color: "#D9D9D9",
                        border: "none",
                        borderRadius: "50%",
                        cursor: "pointer",
                        fontSize: "32px",
                        fontWeight: "bold",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: "50px",
                        height: "50px",
                        boxShadow: "0 2px 6px rgba(0,0,0,0.3)",
                        transition: "all 0.3s ease",
                        transform: isPlacementMode ? "rotate(45deg)" : "rotate(0deg)"
                    }}
                    title={isPlacementMode ? "Désactiver le mode placement" : "Activer le mode placement"}
                >
                    +
                </button>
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
                    Cliquez sur la carte pour placer un équipement
                </div>
            )}

            {/* Modal de placement d'équipement */}
            {equipmentModal.isOpen && (
                <div style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: "100%",
                    background: "rgba(0, 0, 0, 0.5)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 3000
                }}>
                    <div style={{
                        background: "white",
                        borderRadius: "8px",
                        padding: "24px",
                        minWidth: "400px",
                        maxWidth: "90%",
                        boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)"
                    }}>
                        <h2 style={{
                            margin: "0 0 20px 0",
                            color: "#2E2E2E",
                            fontSize: "20px",
                            textAlign: "center"
                        }}>
                            Placer un équipement
                        </h2>

                        {/* Affichage des coordonnées */}
                        {equipmentModal.coordinates && (
                            <div style={{
                                marginBottom: "16px",
                                padding: "12px",
                                backgroundColor: "#f8f9fa",
                                borderRadius: "4px",
                                border: "1px solid #e9ecef"
                            }}>
                                <label style={{
                                    display: "block",
                                    marginBottom: "4px",
                                    fontWeight: "bold",
                                    color: "#2E2E2E",
                                    fontSize: "12px"
                                }}>
                                    Coordonnées GPS :
                                </label>
                                <div style={{
                                    fontSize: "14px",
                                    color: "#495057",
                                    fontFamily: "monospace"
                                }}>
                                    Lat: {equipmentModal.coordinates[1].toFixed(6)}, Lon: {equipmentModal.coordinates[0].toFixed(6)}
                                </div>
                            </div>
                        )}

                        <div style={{ marginBottom: "16px" }}>
                            <label style={{
                                display: "block",
                                marginBottom: "8px",
                                fontWeight: "bold",
                                color: "#2E2E2E"
                            }}>
                                Nom du lieu :
                            </label>
                            <input
                                type="text"
                                value={equipmentModal.name}
                                onChange={(e) => setEquipmentModal(prev => ({ ...prev, name: e.target.value }))}
                                placeholder="Ex: Intersection Place Kleber"
                                style={{
                                    width: "100%",
                                    padding: "10px",
                                    border: "1px solid #ddd",
                                    borderRadius: "4px",
                                    fontSize: "14px",
                                    color: "#2E2E2E",
                                    backgroundColor: "white",
                                    boxSizing: "border-box"
                                }}
                                autoFocus
                            />
                        </div>

                        <div style={{ marginBottom: "16px" }}>
                            <label style={{
                                display: "block",
                                marginBottom: "8px",
                                fontWeight: "bold",
                                color: "#2E2E2E"
                            }}>
                                Type d'équipement :
                            </label>
                            <select
                                value={equipmentModal.type}
                                onChange={(e) => setEquipmentModal(prev => ({ ...prev, type: e.target.value }))}
                                style={{
                                    width: "100%",
                                    padding: "10px",
                                    border: "1px solid #ddd",
                                    borderRadius: "4px",
                                    fontSize: "14px",
                                    color: "#2E2E2E",
                                    backgroundColor: "white",
                                    boxSizing: "border-box"
                                }}
                            >
                                {EQUIPMENT_TYPES.map(type => (
                                    <option key={type.value} value={type.value}>
                                        {type.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div style={{ marginBottom: "24px" }}>
                            <label style={{
                                display: "block",
                                marginBottom: "8px",
                                fontWeight: "bold",
                                color: "#2E2E2E"
                            }}>
                                Quantité :
                            </label>
                            <input
                                type="number"
                                min="1"
                                max="999"
                                value={equipmentModal.quantity}
                                onChange={(e) => setEquipmentModal(prev => ({ ...prev, quantity: parseInt(e.target.value) || 1 }))}
                                style={{
                                    width: "100%",
                                    padding: "10px",
                                    border: "1px solid #ddd",
                                    borderRadius: "4px",
                                    fontSize: "14px",
                                    color: "#2E2E2E",
                                    backgroundColor: "white",
                                    boxSizing: "border-box"
                                }}
                            />
                        </div>

                        <div style={{
                            display: "flex",
                            gap: "12px",
                            justifyContent: "flex-end"
                        }}>
                            <button
                                onClick={handleEquipmentCancel}
                                style={{
                                    padding: "10px 20px",
                                    border: "1px solid #ddd",
                                    background: "white",
                                    color: "#2E2E2E",
                                    borderRadius: "4px",
                                    cursor: "pointer",
                                    fontSize: "14px",
                                    fontWeight: "bold"
                                }}
                            >
                                Annuler
                            </button>
                            <button
                                onClick={handleEquipmentSubmit}
                                disabled={!equipmentModal.name.trim()}
                                style={{
                                    padding: "10px 20px",
                                    border: "none",
                                    background: equipmentModal.name.trim() ? "#C997EA" : "#ccc",
                                    color: "white",
                                    borderRadius: "4px",
                                    cursor: equipmentModal.name.trim() ? "pointer" : "not-allowed",
                                    fontSize: "14px",
                                    fontWeight: "bold"
                                }}
                            >
                                Placer l'équipement
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Bouton d'export Excel en bas à droite */}
            <button
                onClick={exportToExcel}
                style={{
                    position: "absolute",
                    bottom: "80px",
                    right: "20px",
                    zIndex: 2000,
                    padding: "12px 20px",
                    background: "#C997EA",
                    color: "#2d3748",
                    border: "none",
                    borderRadius: "8px",
                    boxShadow: "0 4px 8px rgba(0,0,0,0.3)",
                    cursor: "pointer",
                    fontSize: "14px",
                    fontWeight: "bold",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    transition: "all 0.2s ease"
                }}
                onMouseEnter={(e) => {
                    e.currentTarget.style.background = "#B87BD9";
                    e.currentTarget.style.transform = "scale(1.05)";
                }}
                onMouseLeave={(e) => {
                    e.currentTarget.style.background = "#C997EA";
                    e.currentTarget.style.transform = "scale(1)";
                }}
            >
                <span style={{ fontSize: "18px" }}>📊</span>
                Exporter en Excel
            </button>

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