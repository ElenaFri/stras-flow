import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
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
    eventPerimeters?: Array<{ data: any; projectId: number }>;
    selectedEventId?: number | null;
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
    selectedEventId
}: MapClientProps) {
    const [map, setMap] = useState<any>(null);
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();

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
            }).setView([48.5734, 7.7521], 14);

            // Utiliser tiles OSM locales
            L.tileLayer('/tiles/{z}/{x}/{y}.png', {
                maxZoom: 18,
                minZoom: 13,
                attribution: '© OSM - Strasbourg',
                bounds: bounds
            }).addTo(mapInstance);

            // Contrôles de zoom (décalés vers le bas pour ne pas être couverts)
            const zoomControl = L.control.zoom({ position: 'topleft' });
            zoomControl.addTo(mapInstance);
            // Ajouter du CSS inline pour décaler les contrôles
            const zoomContainer = document.querySelector('.leaflet-top.leaflet-left') as HTMLElement;
            if (zoomContainer) {
                zoomContainer.style.top = '130px';
            }

            // Empêcher le dézoome si les bords ne touchent plus l'écran (largeur ou hauteur)
            mapInstance.on('zoom', () => {
                const mapBounds = mapInstance.getBounds();
                const mapWidth = mapBounds.getEast() - mapBounds.getWest();
                const mapHeight = mapBounds.getNorth() - mapBounds.getSouth();
                const boundsWidth = bounds.getEast() - bounds.getWest();
                const boundsHeight = bounds.getNorth() - bounds.getSouth();
                
                // Si la carte affiche toute la largeur OU toute la hauteur, on est au zoom minimum
                if (mapWidth >= boundsWidth || mapHeight >= boundsHeight) {
                    mapInstance.setMinZoom(mapInstance.getZoom());
                }
            });
            
            setMap(mapInstance);
            onMapReady(mapInstance);
            console.log('MapClient: Carte chargée avec succès');
            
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

    // useEffect pour ouvrir le POIModal après expansion de géométrie
    useEffect(() => {
        if (searchParams.get('createPoi') === 'true') {
            const lat = searchParams.get('lat');
            const lon = searchParams.get('lon');
            
            if (lat && lon) {
                // Nettoyer createPoi pour éviter la boucle infinie
                const currentParams = new URLSearchParams(searchParams);
                currentParams.delete('createPoi');
                
                // Soumettre l'action map-click pour ouvrir le POIModal
                const form = document.createElement('form');
                form.method = 'POST';
                form.action = `/map?${currentParams.toString()}`;
                form.style.display = 'none';
                
                const intentInput = document.createElement('input');
                intentInput.name = 'intent';
                intentInput.value = 'map-click';
                form.appendChild(intentInput);
                
                const latInput = document.createElement('input');
                latInput.name = 'lat';
                latInput.value = lat;
                form.appendChild(latInput);
                
                const lonInput = document.createElement('input');
                lonInput.name = 'lon';
                lonInput.value = lon;
                form.appendChild(lonInput);
                
                document.body.appendChild(form);
                form.requestSubmit();
                document.body.removeChild(form);
            }
        }
    }, [searchParams]);

    // useEffect pour gérer les clics sur la carte (réactif aux searchParams)
    useEffect(() => {
        if (!map) return;

        // Helper pour soumettre des actions via formulaire
        const submitFormAction = (intent: string, data: Record<string, string>) => {
            const params = new URLSearchParams(searchParams);
            const form = document.createElement('form');
            form.method = 'POST';
            form.action = `/map?${params.toString()}`;
            form.style.display = 'none';
            
            const intentInput = document.createElement('input');
            intentInput.name = 'intent';
            intentInput.value = intent;
            form.appendChild(intentInput);
            
            Object.entries(data).forEach(([name, value]) => {
                const input = document.createElement('input');
                input.name = name;
                input.value = value;
                form.appendChild(input);
            });
            
            document.body.appendChild(form);
            form.requestSubmit();
            document.body.removeChild(form);
        };

        const handleMapClick = (e: any) => {
            console.log('🗺️ Map clicked!', {
                drawing: searchParams.get('drawing'),
                mode: searchParams.get('mode'),
                lat: e.latlng.lat,
                lng: e.latlng.lng
            });
            
            // Mode placement équipement
            if (searchParams.get('mode') === 'equipmentPlacement') {
                const typeId = searchParams.get('eqType');
                const quantity = searchParams.get('eqQty');
                const poiId = searchParams.get('poiId');
                
                if (!typeId || !quantity || !poiId) {
                    alert('Paramètres manquants pour placer l\'équipement.');
                    return;
                }
                
                submitFormAction('create-equipment', {
                    typeId: typeId,
                    quantity: quantity,
                    poiId: poiId,
                    lat: e.latlng.lat.toString(),
                    lon: e.latlng.lng.toString()
                });
                return;
            }
            
            // Mode placement POI
            if (searchParams.get('mode') === 'placement') {
                const clickedPoint: [number, number] = [e.latlng.lng, e.latlng.lat];
                
                // Vérifier si un projet est sélectionné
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
                
                if (!isInside) {
                    const shouldExpand = confirm(
                        '⚠️ Le point est en dehors du périmètre du projet.\n\n' +
                        'Voulez-vous agrandir la géométrie du projet pour inclure ce point ?'
                    );
                    
                    if (!shouldExpand) {
                        return;
                    }
                    
                    submitFormAction('expand-geometry', {
                        projectId: String(selectedEventId),
                        pointLng: String(clickedPoint[0]),
                        pointLat: String(clickedPoint[1])
                    });
                    return;
                }
                
                submitFormAction('map-click', {
                    lat: e.latlng.lat.toString(),
                    lon: e.latlng.lng.toString()
                });
            }
            
            // Mode dessin de polygone pour événement
            if (searchParams.get('drawing') === 'true') {
                const polygonPointsStr = searchParams.get('polygonPoints');
                const points = polygonPointsStr ? JSON.parse(polygonPointsStr) : [];
                
                // Validation: coordonnées valides
                const lng = e.latlng.lng;
                const lat = e.latlng.lat;
                
                if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
                    alert('Coordonnées invalides');
                    return;
                }
                
                // Vérifier si on clique proche du premier point pour fermer
                if (points.length > 2) {
                    const firstPoint = points[0];
                    const clickedPoint = [lng, lat];
                    const distance = Math.sqrt(
                        Math.pow(firstPoint[0] - clickedPoint[0], 2) + 
                        Math.pow(firstPoint[1] - clickedPoint[1], 2)
                    );
                    
                    // Si la distance est < 0.001 degrés (~100m), on ferme le polygone
                    if (distance < 0.001) {
                        // Validation: minimum 3 points pour un polygone
                        if (points.length < 3) {
                            alert('Un polygone doit avoir au moins 3 points');
                            return;
                        }
                        
                        const newParams = new URLSearchParams(searchParams);
                        newParams.delete('drawing');
                        newParams.delete('polygonPoints');
                        newParams.set('geometry', JSON.stringify({
                            type: 'Polygon',
                            coordinates: [points]
                        }));
                        newParams.set('step', '4');
                        navigate(`/map/events/new?${newParams.toString()}`);
                        return;
                    }
                }
                
                // Limite de sécurité: maximum 1000 points
                if (points.length >= 1000) {
                    alert('Nombre maximum de points atteint (1000)');
                    return;
                }
                
                // Ajouter le nouveau point
                points.push([lng, lat]);
                
                // Mettre à jour les points dans l'URL via React Router
                const newParams = new URLSearchParams(searchParams);
                newParams.set('polygonPoints', JSON.stringify(points));
                setSearchParams(newParams);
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
                    const mode = new URLSearchParams(window.location.search).get('mode');
                    if (mode === 'equipmentPlacement') {
                        // Ne rien faire, laisser le clic passer à la carte
                        return;
                    }
                    
                    const form = document.createElement('form');
                    form.method = 'POST';
                    form.action = '/map';
                    form.style.display = 'none';
                    
                    const intentInput = document.createElement('input');
                    intentInput.name = 'intent';
                    intentInput.value = 'poi-click';
                    form.appendChild(intentInput);
                    
                    const poiIdInput = document.createElement('input');
                    poiIdInput.name = 'poiId';
                    poiIdInput.value = poi.id.toString();
                    form.appendChild(poiIdInput);
                    
                    document.body.appendChild(form);
                    form.submit();
                });
            });

            // Ajouter équipements (décalés légèrement pour ne pas cacher le POI)
            const equipmentMarkers: L.Marker[] = [];
            equipments.forEach((eq: BackendEquipment, index: number) => {
                const type = frontendTypes.find((t: FrontendEquipmentType) => t.backendId === eq.typeId);
                const typeLabel = type?.label || 'Équipement';
                
                // Décalage léger en fonction de l'index pour empiler les équipements
                const latOffset = 0.0001 * (index + 1);
                
                const marker = L.marker([eq.lat + latOffset, eq.lon], {
                    icon: L.divIcon({
                        className: 'equipment-marker',
                        html: `<div style="background: #8A33A6; color: white; padding: 4px 8px; border-radius: 4px; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3); font-weight: bold; font-size: 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 150px; display: flex; align-items: center; justify-content: center;">${typeLabel}: ${eq.quantity}</div>`,
                        iconSize: [150, 24],
                        iconAnchor: [75, 24]
                    })
                }).addTo(map).bindPopup(`<strong>${typeLabel}</strong><br>Quantité: ${eq.quantity}`);
                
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
    }, [map, pois, equipments, frontendTypes, searchParams]);

    // useEffect pour afficher toutes les géométries de tous les projets
    useEffect(() => {
        console.log('🔍 Geometries update:', { 
            hasMap: !!map, 
            eventPerimeters, 
            selectedEventId 
        });
        if (!map || !eventPerimeters || eventPerimeters.length === 0) return;

        import("leaflet").then((L) => {
            // Supprimer les anciennes géométries
            map.eachLayer((layer: any) => {
                if (layer.options?.className === 'project-geometry') {
                    map.removeLayer(layer);
                }
            });

            // Ajouter tous les périmètres (geometries) du projet
            const allBounds: any[] = [];
            const mode = searchParams.get('mode');
            const isPlacementMode = mode === 'placement' || mode === 'equipmentPlacement';
            
            eventPerimeters.forEach((perimeter: any) => {
                if (perimeter && perimeter.data && perimeter.data.type) {
                    const isSelected = selectedEventId === perimeter.projectId;
                    const perimeterLayer = L.geoJSON(perimeter.data, {
                        style: {
                            color: isSelected ? '#8A33A6' : '#58A84C',
                            weight: isSelected ? 4 : 2,
                            opacity: isSelected ? 1 : 0.6,
                            fillColor: isSelected ? '#8A33A6' : '#58A84C',
                            fillOpacity: isSelected ? 0.3 : 0.15,
                            className: 'project-geometry'
                        } as any,
                        // Rendre non-interactif en mode placement pour laisser passer les clics
                        interactive: !isPlacementMode
                    }).addTo(map);

                    // Ajouter un clic sur le périmètre pour ouvrir la page de l'événement
                    // Seulement si on n'est PAS en mode placement
                    if (perimeter.projectId && !isPlacementMode) {
                        perimeterLayer.on('click', (e: any) => {
                            // Empêcher le clic de se propager à la carte
                            if (e.originalEvent) {
                                e.originalEvent.stopPropagation();
                            }
                            L.DomEvent.stopPropagation(e);
                            // Rediriger vers la page de l'événement
                            navigate(`/map/events/${perimeter.projectId}`);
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

            // Zoomer seulement si un projet spécifique est sélectionné
            if (selectedEventId && allBounds.length > 0) {
                setTimeout(() => {
                    const combinedBounds = allBounds.reduce((acc, bounds) => {
                        return acc ? acc.extend(bounds) : bounds;
                    }, null);
                    
                    if (combinedBounds) {
                        map.fitBounds(combinedBounds, { padding: [30, 30], maxZoom: 17 });
                    }
                }, 100);
            }
        });
    }, [map, eventPerimeters, selectedEventId, searchParams]);

    // useEffect pour afficher les points du polygone en cours de dessin
    useEffect(() => {
        if (!map) return;
        
        const isDrawing = searchParams.get('drawing') === 'true';
        const polygonPointsStr = searchParams.get('polygonPoints');
        
        if (!isDrawing || !polygonPointsStr) {
            map.eachLayer((layer: any) => {
                if (layer.options?.className === 'polygon-drawing-marker' || layer.options?.className === 'polygon-drawing-line') {
                    map.removeLayer(layer);
                }
            });
            return;
        }
        
        const polygonPoints = JSON.parse(polygonPointsStr);
        
        import("leaflet").then((L) => {
            map.eachLayer((layer: any) => {
                if (layer.options?.className === 'polygon-drawing-marker' || layer.options?.className === 'polygon-drawing-line') {
                    map.removeLayer(layer);
                }
            });
            
            polygonPoints.forEach((point: [number, number], index: number) => {
                const marker = L.circleMarker([point[1], point[0]], {
                    radius: 6,
                    fillColor: '#58A84C',
                    color: 'white',
                    weight: 2,
                    opacity: 1,
                    fillOpacity: 1,
                    className: 'polygon-drawing-marker'
                } as any).addTo(map);
                
                if (index === 0 && polygonPoints.length > 2) {
                    marker.setRadius(10);
                }
            });
            
            if (polygonPoints.length > 1) {
                const latlngs = polygonPoints.map((p: [number, number]) => [p[1], p[0]]);
                L.polyline(latlngs, {
                    color: '#58A84C',
                    weight: 3,
                    opacity: 0.8,
                    className: 'polygon-drawing-line'
                } as any).addTo(map);
            }
        });
    }, [map, searchParams]);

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
                                    const form = document.createElement('form');
                                    form.method = 'POST';
                                    form.action = '/map';
                                    form.style.display = 'none';
                                    
                                    const intentInput = document.createElement('input');
                                    intentInput.type = 'hidden';
                                    intentInput.name = 'intent';
                                    intentInput.value = 'map-click';
                                    form.appendChild(intentInput);
                                    
                                    const latInput = document.createElement('input');
                                    latInput.type = 'hidden';
                                    latInput.name = 'lat';
                                    latInput.value = result.lat.toString();
                                    form.appendChild(latInput);
                                    
                                    const lonInput = document.createElement('input');
                                    lonInput.type = 'hidden';
                                    lonInput.name = 'lon';
                                    lonInput.value = result.lon.toString();
                                    form.appendChild(lonInput);
                                    
                                    document.body.appendChild(form);
                                    form.requestSubmit();
                                    document.body.removeChild(form);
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
                    backgroundColor: "#58A84C",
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
