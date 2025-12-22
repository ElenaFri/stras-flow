import { useEffect, useState } from "react";
import { useNavigate, useSearchParams, useRevalidator } from "react-router";
import type { POI, BackendEquipment, FrontendEquipmentType } from "./types";
import type { SearchResult } from "./utils/searchHelpers";
import { isPointInGeometries } from "./utils/geometry";

export interface MapClientProps {
    pois: POI[];
    equipments: BackendEquipment[];
    frontendTypes: FrontendEquipmentType[];
    osmFeatures: any;
    searchResults?: SearchResult[];
    onMapReady: (map: any) => void;
    onOsmFeaturesLoad: (features: any) => void;
    eventPerimeters?: Array<{ data: any; eventId: number }>;
    selectedEventId?: number | null;
    searchParams?: URLSearchParams;
}

export function MapClient({
    pois,
    equipments,
    frontendTypes,
    osmFeatures,
    searchResults,
    onMapReady,
    onOsmFeaturesLoad,
    eventPerimeters,
    selectedEventId,
    searchParams: searchParamsFromParent
}: MapClientProps) {
    const [map, setMap] = useState<any>(null);
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();
    const revalidator = useRevalidator();

    useEffect(() => {
        let mounted = true;
        let mapInstance: any = null;

        async function initLeaflet() {
            const L = await import("leaflet");
            await import("leaflet/dist/leaflet.css");

            if (!mounted) return;

            // Créer la carte centrée sur Strasbourg avec limites de zoom
            const bounds = L.latLngBounds(
                L.latLng(48.50, 7.65),  // Sud-Ouest
                L.latLng(48.65, 7.85)   // Nord-Est
            );
            
            mapInstance = L.map("map", { 
                zoomControl: false,
                maxBounds: bounds,
                maxBoundsViscosity: 1.0
            }).setView([48.5734, 7.7521], 15); // Position initiale : Strasbourg

            // Utiliser tuiles locales minimalistes
            L.tileLayer('/tiles/{z}/{x}/{y}.png', {
                maxZoom: 19,
                minZoom: 14,
                attribution: '© OpenStreetMap contributors © CARTO',
                updateWhenIdle: false,
                updateWhenZooming: false,
                keepBuffer: 2
            }).addTo(mapInstance);
            
            setMap(mapInstance);
            onMapReady(mapInstance);
            
            // Charger les données OSM pour la recherche
            loadOSMData();
        }

        async function loadOSMData() {
            try {
                console.log('Chargement des données OSM pour la recherche...');
                const response = await fetch('/map.osm');
                const osmXml = await response.text();
                
                // Convertir OSM XML en GeoJSON simple
                const parser = new DOMParser();
                const xmlDoc = parser.parseFromString(osmXml, 'text/xml');
                
                const features: any[] = [];
                
                // Extraire les nodes avec des noms (POIs, adresses, etc)
                const nodes = xmlDoc.querySelectorAll('node');
                nodes.forEach(node => {
                    const nameTag = node.querySelector('tag[k="name"]');
                    const addrHouseNumberTag = node.querySelector('tag[k="addr:housenumber"]');
                    const addrStreetTag = node.querySelector('tag[k="addr:street"]');
                    
                    // Inclure les nodes avec nom OU avec adresse
                    if (nameTag || addrHouseNumberTag || addrStreetTag) {
                        const lat = parseFloat(node.getAttribute('lat') || '0');
                        const lon = parseFloat(node.getAttribute('lon') || '0');
                        
                        // Extraire tous les tags pertinents
                        const properties: any = {};
                        const tags = node.querySelectorAll('tag');
                        tags.forEach(tag => {
                            const k = tag.getAttribute('k');
                            const v = tag.getAttribute('v');
                            if (k && v) {
                                properties[k] = v;
                            }
                        });
                        
                        features.push({
                            type: 'Feature',
                            geometry: {
                                type: 'Point',
                                coordinates: [lon, lat]
                            },
                            properties
                        });
                    }
                });
                
                // Extraire les ways avec des noms (rues, bâtiments, etc)
                const ways = xmlDoc.querySelectorAll('way');
                ways.forEach(way => {
                    const nameTag = way.querySelector('tag[k="name"]');
                    if (nameTag) {
                        const nds = way.querySelectorAll('nd');
                        if (nds.length > 0) {
                            const coords: [number, number][] = [];
                            nds.forEach(nd => {
                                const ref = nd.getAttribute('ref');
                                const refNode = xmlDoc.querySelector(`node[id="${ref}"]`);
                                if (refNode) {
                                    const lat = parseFloat(refNode.getAttribute('lat') || '0');
                                    const lon = parseFloat(refNode.getAttribute('lon') || '0');
                                    coords.push([lon, lat]);
                                }
                            });
                            
                            if (coords.length > 0) {
                                // Extraire tous les tags du way
                                const properties: any = {};
                                const tags = way.querySelectorAll('tag');
                                tags.forEach(tag => {
                                    const k = tag.getAttribute('k');
                                    const v = tag.getAttribute('v');
                                    if (k && v) {
                                        properties[k] = v;
                                    }
                                });
                                
                                features.push({
                                    type: 'Feature',
                                    geometry: {
                                        type: 'LineString',
                                        coordinates: coords
                                    },
                                    properties
                                });
                            }
                        }
                    }
                });
                
                const geojson = {
                    type: 'FeatureCollection',
                    features
                };
                
                onOsmFeaturesLoad(geojson);
                console.log(`${features.length} éléments OSM chargés pour la recherche`);
            } catch (err) {
                console.error('Erreur chargement OSM:', err);
            }
        }

        console.log('MapClient: Initialisation Leaflet...');
        initLeaflet().catch(err => {
            console.error('MapClient: Erreur fatale:', err);
        });

        return () => {
            mounted = false;
            if (mapInstance) mapInstance.remove();
        };
    }, []);

    // useEffect pour centrer la carte selon les paramètres lat/lon/zoom de l'URL
    useEffect(() => {
        if (!map) return;

        const lat = searchParams.get('lat');
        const lon = searchParams.get('lon');
        const zoom = searchParams.get('zoom');

        console.log('MapClient: Paramètres URL détectés:', { lat, lon, zoom });

        if (lat && lon) {
            const latNum = parseFloat(lat);
            const lonNum = parseFloat(lon);
            const zoomNum = zoom ? parseInt(zoom, 10) : 18;

            if (!isNaN(latNum) && !isNaN(lonNum)) {
                console.log('MapClient: Centrage carte sur:', latNum, lonNum, 'zoom:', zoomNum);
                map.setView([latNum, lonNum], zoomNum);
            } else {
                console.log('MapClient: Coordonnées invalides');
            }
        }
    }, [map, searchParams]);

    // useEffect supprimé : pas de recentrage automatique

    // useEffect pour gérer les clics sur la carte (réactif aux searchParams)
    useEffect(() => {
        if (!map) return;

        const handleMapClick = (e: any) => {
            
            // Mode placement équipement
            if (searchParams.get('mode') === 'equipmentPlacement') {
                const typeId = searchParams.get('eqType');
                const elements = searchParams.get('eqElements');
                const elementLength = searchParams.get('eqLength');
                const poiId = searchParams.get('poiId');
                
                if (!typeId || !elements || !poiId) {
                    alert('Paramètres manquants pour placer l\'équipement.');
                    return;
                }
                
                // Créer l'équipement directement via fetch puis recharger
                const createEquipment = async () => {
                    try {
                        const response = await fetch(`http://localhost:4000/api/equipments`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                                typeId: Number(typeId),
                                poiId: Number(poiId),
                                elements: Number(elements),
                                elementLength: elementLength ? Number(elementLength) : null,
                                lat: e.latlng.lat,
                                lon: e.latlng.lng
                            })
                        });

                        if (!response.ok) {
                            const errorText = await response.text();
                            throw new Error(`Erreur API: ${response.status} - ${errorText}`);
                        }

                        // Nettoyer les paramètres et naviguer
                        const params = new URLSearchParams(searchParams);
                        params.delete("poiId");
                        params.delete("eqType");
                        params.delete("eqElements");
                        params.delete("eqLength");
                        params.delete("mode");
                        
                        navigate(`/map?${params.toString()}`, { replace: true });
                        
                        // Revalider pour recharger les données
                        revalidator.revalidate();
                    } catch (error) {
                        alert(`Erreur lors de la création de l'équipement: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
                    }
                };
                
                createEquipment();
                return;
            }
            
            // Mode placement POI
            if (searchParams.get('mode') === 'placement') {
                const clickedPoint: [number, number] = [e.latlng.lng, e.latlng.lat];
                
                // Vérifier si un événement est sélectionné
                if (!selectedEventId) {
                    alert('Veuillez sélectionner un projet avant de placer un point d\'intérêt.');
                    return;
                }
                
                // Vérifier si le point est dans le périmètre du projet
                if (!eventPerimeters || eventPerimeters.length === 0) {
                    alert('Le projet sélectionné n\'a pas de périmètre défini.');
                    return;
                }
                
                const isInside = isPointInGeometries(clickedPoint, eventPerimeters);
                
                // Si le point est hors du périmètre, agrandir automatiquement la géométrie
                if (!isInside) {
                    // Créer et soumettre le formulaire pour expand-geometry
                    const expandGeometry = async () => {
                        try {
                            const params = new URLSearchParams(searchParams);
                            const formData = new FormData();
                            formData.append('intent', 'expand-geometry');
                            formData.append('eventId', String(selectedEventId));
                            formData.append('pointLng', String(clickedPoint[0]));
                            formData.append('pointLat', String(clickedPoint[1]));
                            
                            const response = await fetch(`/map?${params.toString()}`, {
                                method: 'POST',
                                body: formData
                            });
                            
                            if (response.ok && response.redirected) {
                                window.location.href = response.url;
                            } else {
                                window.location.reload();
                            }
                        } catch (error) {
                            console.error('Erreur expand-geometry:', error);
                            alert('Erreur lors de l\'extension de la géométrie');
                        }
                    };
                    expandGeometry();
                    return;
                }
                
                // Naviguer vers la route de création POI avec les coordonnées
                const params = new URLSearchParams(searchParams);
                params.set('lat', e.latlng.lat.toString());
                params.set('lon', e.latlng.lng.toString());
                navigate(`/map/poi/new?${params.toString()}`);
            }
        };

        map.on('click', handleMapClick);

        return () => {
            map.off('click', handleMapClick);
        };
    }, [map, searchParams, navigate, setSearchParams]);

    // useEffect séparé pour ajouter POIs et équipements quand les données changent
    useEffect(() => {
        if (!map) return;

        // Import dynamique de Leaflet
        import("leaflet").then((L) => {
            // Supprimer tous les markers existants (sauf les tiles)
            map.eachLayer((layer: any) => {
                if (layer instanceof L.Marker) {
                    map.removeLayer(layer);
                }
            });

            // Ajouter POIs (toujours visibles, même avec équipements)
            pois.forEach((poi: POI) => {
                // Compter les équipements associés à ce POI
                const equipmentCount = equipments.filter((eq: BackendEquipment) => eq.poiId === poi.id).length;
                
                const marker = L.marker([poi.lat, poi.lon], {
                    icon: L.divIcon({
                        className: 'poi-marker',
                        html: `<div data-poi-id="${poi.id}" style="background: #D8B51E; width: 24px; height: 24px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3); position: relative; z-index: 10;"></div>`,
                        iconSize: [24, 24],
                        iconAnchor: [12, 12]
                    })
                }).addTo(map);
                
                // Tooltip au survol avec nom et nombre d'équipements
                marker.bindTooltip(`${poi.name} (${equipmentCount})`, {
                    permanent: false,
                    direction: 'top',
                    offset: [0, -12],
                    className: 'poi-tooltip'
                });
                
                marker.bindPopup(`<strong>${poi.name}</strong><br>${poi.address || ''}`);
                
                // Ne pas intercepter les clics sur POI en mode placement d'équipement
                // pour permettre le clic sur la carte
                marker.on('click', (e: any) => {
                    // En mode equipmentPlacement, empêcher l'ouverture du modal POI
                    const mode = searchParams.get('mode');
                    if (mode === 'equipmentPlacement') {
                        // Ne rien faire, laisser le clic passer à la carte
                        return;
                    }
                    
                    // Naviguer vers la route d'équipement du POI
                    const params = new URLSearchParams(searchParams);
                    navigate(`/map/poi/${poi.id}/equipment?${params.toString()}`);
                });
            });

            // Ajouter équipements
            const equipmentMarkers: L.Marker[] = [];
            equipments.forEach((eq: BackendEquipment, index: number) => {
                const type = frontendTypes.find((t: FrontendEquipmentType) => t.backendId === eq.typeId);
                const typeLabel = type?.label || 'Équipement';
                
                // Trouver le POI associé
                const associatedPoi = pois.find((p: POI) => p.id === eq.poiId);
                const poiName = associatedPoi?.name || 'POI inconnu';
                
                const marker = L.marker([eq.lat, eq.lon], {
                    icon: L.divIcon({
                        className: 'equipment-marker',
                        html: `<div style="background: #8A33A6; color: white; padding: 4px 8px; border-radius: 4px; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3); font-weight: bold; font-size: 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 150px; display: flex; align-items: center; justify-content: center;">${typeLabel}: ${eq.elements}${eq.elementLength ? ` (${eq.elementLength}m)` : ''}</div>`,
                        iconSize: [150, 24],
                        iconAnchor: [75, 12]
                    })
                }).addTo(map).bindPopup(`<strong>${typeLabel}</strong><br>Éléments : ${eq.elements}${eq.elementLength ? `<br>Longueur/élément : ${eq.elementLength}m` : ''}<br>Pour : ${poiName}`);
                
                equipmentMarkers.push(marker);
            });
            
            // Gérer la visibilité des équipements selon le zoom
            const updateEquipmentVisibility = () => {
                const zoom = map.getZoom();
                equipmentMarkers.forEach(marker => {
                    if (zoom < 16) {
                        marker.remove();
                    } else if (!map.hasLayer(marker)) {
                        marker.addTo(map);
                    }
                });
            };
            
            map.on('zoomend', updateEquipmentVisibility);
            updateEquipmentVisibility();
        });
    }, [map, pois, equipments, frontendTypes, searchParams, selectedEventId]);

    // useEffect pour afficher toutes les géométries de tous les projets
    useEffect(() => {
        if (!map || !eventPerimeters) return;

        import("leaflet").then((L) => {
            // Supprimer les anciennes géométries (toujours nettoyer, même si eventPerimeters est vide)
            map.eachLayer((layer: any) => {
                if (layer.options?.className === 'project-geometry') {
                    map.removeLayer(layer);
                }
            });

            // Si pas de géométries à afficher, on s'arrête ici après le nettoyage
            if (eventPerimeters.length === 0) return;

            // Ajouter tous les périmètres (geometries) du projet
            const allBounds: any[] = [];
            const mode = searchParams.get('mode');
            const isPlacementMode = mode === 'placement' || mode === 'equipmentPlacement';
            
            eventPerimeters.forEach((perimeter: any) => {
                if (perimeter && perimeter.coordinates && perimeter.coordinates.type) {
                    const isSelected = selectedEventId === perimeter.eventId;
                    const zoneColor = perimeter.color || '#58A84C';
                    const perimeterLayer = L.geoJSON(perimeter.coordinates, {
                        style: {
                            color: zoneColor,
                            weight: isSelected ? 4 : 2,
                            opacity: isSelected ? 1 : 0.6,
                            fillColor: zoneColor,
                            fillOpacity: isSelected ? 0.3 : 0.15,
                            className: 'project-geometry'
                        } as any,
                        // Rendre non-interactif en mode placement pour laisser passer les clics
                        interactive: !isPlacementMode
                    }).addTo(map);
                    
                    // Ajouter un tooltip avec le nom de la zone
                    if (perimeter.name) {
                        perimeterLayer.bindTooltip(perimeter.name, {
                            permanent: false,
                            direction: 'center',
                            className: 'zone-tooltip'
                        });
                    }

                    // Ajouter un clic sur le périmètre pour ouvrir la page de l'événement
                    // Seulement si on n'est PAS en mode placement
                    if (perimeter.eventId && !isPlacementMode) {
                        perimeterLayer.on('click', (e: any) => {
                            // Empêcher le clic de se propager à la carte
                            if (e.originalEvent) {
                                e.originalEvent.stopPropagation();
                            }
                            L.DomEvent.stopPropagation(e);
                            // Rediriger vers la page de l'événement
                            navigate(`/map/events/${perimeter.eventId}`);
                        });
                        // Changer le curseur au survol pour indiquer la zone cliquable
                        perimeterLayer.on('mouseover', function(e: any) {
                            const layer = e.target;
                            if (layer._path) {
                                layer._path.style.cursor = 'pointer';
                            }
                        });
                        perimeterLayer.on('mouseout', function(e: any) {
                            const layer = e.target;
                            if (layer._path) {
                                layer._path.style.cursor = '';
                            }
                        });
                    }

                    const bounds = perimeterLayer.getBounds();
                    if (bounds.isValid()) {
                        allBounds.push(bounds);
                    }
                }
            });

            // Zoomer sur le projet sélectionné UNIQUEMENT au chargement initial
            if (selectedEventId && allBounds.length > 0) {
                const combinedBounds = allBounds.reduce((acc, bounds) => {
                    return acc ? acc.extend(bounds) : bounds;
                }, null);
                
                if (combinedBounds) {
                    // Zoomer sur la géométrie du projet immédiatement
                    map.fitBounds(combinedBounds, { 
                        padding: [50, 50],
                        maxZoom: 18,
                        animate: false  // Pas d'animation au chargement initial pour être instantané
                    });
                }
            }
        });
    }, [map, eventPerimeters, selectedEventId]); // Retiré searchParams pour éviter les recentrages intempestifs

    // useEffect pour recentrer sur un POI spécifique (après ajout d'équipement par exemple)
    useEffect(() => {
        if (!map) return;
        
        const poiLat = searchParams.get('poiLat');
        const poiLon = searchParams.get('poiLon');
        
        if (poiLat && poiLon) {
            const lat = parseFloat(poiLat);
            const lon = parseFloat(poiLon);
            
            if (!isNaN(lat) && !isNaN(lon)) {
                setTimeout(() => {
                    map.setView([lat, lon], 18, { animate: true });
                }, 100);
            }
        }
    }, [map, searchParams.get('poiLat'), searchParams.get('poiLon')]);

    // useEffect pour afficher les résultats de recherche avec épingles violettes
    useEffect(() => {
        if (!map || !searchResults || searchResults.length === 0) return;

        async function addSearchMarkers() {
            const L = await import("leaflet");
            
            // Supprimer les anciens markers de recherche
            map.eachLayer((layer: any) => {
                if (layer.options?.className === 'search-result-marker') {
                    map.removeLayer(layer);
                }
            });

            // Type guard: searchResults is guaranteed to exist here
            if (!searchResults) return;

            try {
                const results = searchResults;
                
                // Créer l'icône violette en forme d'épingle (design original)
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
                    popupAnchor: [1, -57],
                    shadowSize: [50, 50],
                    shadowAnchor: [25, 50]
                });
                
                results.forEach((result, index: number) => {
                    // Marqueur temporaire violet pour le résultat
                    const marker = L.marker([result.lat, result.lon], {
                        icon: purpleIcon
                    } as any).addTo(map);
                    
                    // Stocker la classe comme propriété custom
                    (marker.options as any).className = 'search-result-marker';
                    
                    // Popup avec emoji + pour ajouter comme POI (design original)
                    let popupContent = `<strong>${result.name}</strong>`;
                    if (result.address) {
                        popupContent += `<br>${result.address}`;
                    }
                    popupContent += `<br><div style="text-align: center; font-size: 24px; cursor: pointer; margin-top: 8px;" title="Ajouter comme point d'intérêt">➕</div>`;
                    
                    marker.bindPopup(popupContent);
                    
                    // Ajouter un événement au clic sur le bouton +
                    marker.on('popupopen', () => {
                        const popupElement = marker.getPopup()?.getElement();
                        if (popupElement) {
                            const button = popupElement.querySelector('div[title="Ajouter comme point d\'intérêt"]');
                            if (button) {
                                (button as HTMLElement).onclick = () => {
                                    const currentParams = new URLSearchParams(window.location.search);
                                    currentParams.set('lat', result.lat.toString());
                                    currentParams.set('lon', result.lon.toString());
                                    
                                    navigate(`/map/poi/new?${currentParams.toString()}`);
                                };
                            }
                        }
                    });
                    
                    if (index === 0) marker.openPopup();
                });
            } catch (e) {
                console.error('Erreur parsing search results:', e);
            }
        }

        addSearchMarkers();
    }, [map, searchResults]);

    const mode = searchParams.get('mode');
    const showPlacementMessage = mode === 'equipmentPlacement';

    return (
        <>
            <div 
                id="map" 
                style={{ 
                    height: "100%", 
                    width: "100%", 
                    position: "relative",
                    zIndex: 1
                }} 
            />
            {showPlacementMessage && (
                <div style={{
                    position: "absolute",
                    top: "20px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    backgroundColor: "rgba(138, 51, 166, 0.95)",
                    color: "white",
                    padding: "15px 25px",
                    borderRadius: "8px",
                    fontWeight: "bold",
                    fontSize: "16px",
                    zIndex: 1000,
                    boxShadow: "0 4px 6px rgba(0,0,0,0.3)",
                    pointerEvents: "none"
                }}>
                    📍 Cliquez sur la carte pour placer l'équipement
                </div>
            )}
        </>
    );
}
