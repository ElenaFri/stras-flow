import { useEffect, useState } from "react";
import type { POI, BackendEquipment, FrontendEquipmentType } from "./types";
import type { SearchResult } from "./utils/searchHelpers";

export interface MapClientProps {
    pois: POI[];
    equipments: BackendEquipment[];
    frontendTypes: FrontendEquipmentType[];
    osmFeatures: any;
    searchResults?: SearchResult[];
    onMapReady: (map: any) => void;
    onOsmFeaturesLoad: (features: any) => void;
}

export function MapClient({
    pois,
    equipments,
    frontendTypes,
    osmFeatures,
    searchResults,
    onMapReady,
    onOsmFeaturesLoad
}: MapClientProps) {
    const [map, setMap] = useState<any>(null);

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

            // Contrôles de zoom
            L.control.zoom({ position: 'topleft' }).addTo(mapInstance);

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
            
            // Handler de clic qui soumet vers l'action
            mapInstance.on('click', (e: any) => {
                const params = new URLSearchParams(window.location.search);
                if (params.get('mode') === 'placement') {
                    // Soumettre vers l'action map-click
                    const form = document.createElement('form');
                    form.method = 'POST';
                    form.action = '/map';
                    form.style.display = 'none';
                    
                    const intentInput = document.createElement('input');
                    intentInput.name = 'intent';
                    intentInput.value = 'map-click';
                    form.appendChild(intentInput);
                    
                    const latInput = document.createElement('input');
                    latInput.name = 'lat';
                    latInput.value = e.latlng.lat.toString();
                    form.appendChild(latInput);
                    
                    const lonInput = document.createElement('input');
                    lonInput.name = 'lon';
                    lonInput.value = e.latlng.lng.toString();
                    form.appendChild(lonInput);
                    
                    document.body.appendChild(form);
                    form.requestSubmit();
                    document.body.removeChild(form);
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
                    if (nameTag) {
                        const lat = parseFloat(node.getAttribute('lat') || '0');
                        const lon = parseFloat(node.getAttribute('lon') || '0');
                        const name = nameTag.getAttribute('v') || '';
                        
                        features.push({
                            type: 'Feature',
                            geometry: {
                                type: 'Point',
                                coordinates: [lon, lat]
                            },
                            properties: { name }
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
                                features.push({
                                    type: 'Feature',
                                    geometry: {
                                        type: 'LineString',
                                        coordinates: coords
                                    },
                                    properties: { 
                                        name: nameTag.getAttribute('v') || '',
                                        highway: way.querySelector('tag[k="highway"]')?.getAttribute('v')
                                    }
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
                const marker = L.marker([poi.lat, poi.lon], {
                    icon: L.divIcon({
                        className: 'poi-marker',
                        html: `<div style="background: #D8B51E; width: 24px; height: 24px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3); position: relative; z-index: 10;"></div>`,
                        iconSize: [24, 24],
                        iconAnchor: [12, 12]
                    })
                }).addTo(map);
                
                marker.bindPopup(`<strong>${poi.name}</strong><br>${poi.address || ''}`);
                marker.on('click', () => {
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
    }, [map, pois, equipments, frontendTypes]);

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

    return (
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
    );
}
