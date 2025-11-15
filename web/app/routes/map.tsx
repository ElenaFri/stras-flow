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
    const searchMarkersRef = useRef<any[]>([]); // Marqueurs de recherche (plusieurs)
    const tileLayerRef = useRef<any>(null); // Référence pour la couche de tuiles
    const localDatabase = useRef<any[]>([]); // Base de données locale créée depuis le fichier OSM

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

            // CRÉER LA BASE DE DONNÉES LOCALE pour la recherche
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