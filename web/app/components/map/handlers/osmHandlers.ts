import type { FeatureCollection, Geometry, GeoJsonProperties } from "geojson";
import osmtogeojson from "osmtogeojson";

interface OSMHandlersParams {
    osmFeaturesRef: React.MutableRefObject<any[]>;
    localDatabase: React.MutableRefObject<any[]>;
    leafletRef: React.MutableRefObject<any>;
    setLoadingProgress: (progress: number) => void;
    addTextAlongPath: (layer: any, text: string, map: any) => void;
    removeTextFromPath: (layer: any) => void;
}

export function createOSMHandlers({
    osmFeaturesRef,
    localDatabase,
    leafletRef,
    setLoadingProgress,
    addTextAlongPath,
    removeTextFromPath
}: OSMHandlersParams) {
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

                // Exclure tous les points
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



                    // Affichage des noms de rues selon le niveau de zoom
                    if (tags.name && tags.highway) {
                        const currentZoom = map.getZoom();
                        const isPrimaryRoad = ['motorway', 'trunk', 'primary', 'secondary'].includes(tags.highway);
                        
                        // Zoom 15: routes principales uniquement
                        // Zoom 16+: toutes les routes
                        if ((currentZoom === 15 && isPrimaryRoad) || currentZoom > 15) {
                            setTimeout(() => {
                                addTextAlongPath(layer, tags.name, map);
                            }, 100);
                        }
                    }

                    // Gestion dynamique selon le zoom
                    map.on('zoomend', () => {
                        const currentZoom = map.getZoom();

                        if (tags.name && tags.highway) {
                            const isPrimaryRoad = ['motorway', 'trunk', 'primary', 'secondary'].includes(tags.highway);
                            
                            // Nettoyer les anciens textes
                            removeTextFromPath(layer);

                            // Zoom 15: routes principales uniquement
                            // Zoom 16+: toutes les routes
                            if ((currentZoom === 15 && isPrimaryRoad) || currentZoom > 15) {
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

            // Créer les marqueurs de numéros de maison (après le chargement de la carte)
            const houseNumberMarkers: any[] = [];
            geojson.features.forEach((feature: any) => {
                const tags = feature.properties.tags || {};
                const houseNumber = tags['addr:housenumber'] || tags.housenumber;
                
                if (houseNumber && feature.geometry.type === 'Point') {
                    const coords = feature.geometry.coordinates;
                    const marker = L.marker([coords[1], coords[0]], {
                        icon: L.divIcon({
                            html: houseNumber,
                            className: 'house-number-marker',
                            iconSize: [20, 20]
                        }),
                        interactive: false
                    });
                    
                    if (map.getZoom() >= 17) {
                        marker.addTo(map);
                    }
                    houseNumberMarkers.push(marker);
                }
            });

            // Gestion du zoom
            map.on('zoomend', () => {
                const currentZoom = map.getZoom();
                houseNumberMarkers.forEach(marker => {
                    if (currentZoom >= 17) {
                        if (!map.hasLayer(marker)) {
                            marker.addTo(map);
                        }
                    } else {
                        if (map.hasLayer(marker)) {
                            map.removeLayer(marker);
                        }
                    }
                });
            });

            setLoadingProgress(100);

        } catch (err) {
            console.error("Erreur lors du chargement des données OSM:", err);
        }
    };

    return { loadOSMData };
}
