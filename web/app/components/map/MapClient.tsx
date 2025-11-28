import { useEffect, useState } from "react";
import type { POI, BackendEquipment, FrontendEquipmentType } from "./types";

export interface MapClientProps {
    pois: POI[];
    equipments: BackendEquipment[];
    frontendTypes: FrontendEquipmentType[];
    osmFeatures: any;
    onMapReady: (map: any) => void;
    onOsmFeaturesLoad: (features: any) => void;
}

export function MapClient({
    pois,
    equipments,
    frontendTypes,
    osmFeatures,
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

            // Créer la carte centrée sur Strasbourg
            mapInstance = L.map("map", { zoomControl: false }).setView([48.5734, 7.7521], 14);

            // Utiliser tiles OSM locales
            L.tileLayer('/tiles/{z}/{x}/{y}.png', {
                maxZoom: 18,
                minZoom: 13,
                attribution: '© OSM - Strasbourg'
            }).addTo(mapInstance);

            // Contrôles de zoom
            L.control.zoom({ position: 'topleft' }).addTo(mapInstance);
            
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

            // Ajouter POIs
            pois.forEach((poi: POI) => {
                const marker = L.marker([poi.lat, poi.lon], {
                    icon: L.divIcon({
                        className: 'poi-marker',
                        html: `<div style="background: #D8B51E; width: 24px; height: 24px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);"></div>`,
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

            // Ajouter équipements
            equipments.forEach((eq: BackendEquipment) => {
                const type = frontendTypes.find((t: FrontendEquipmentType) => t.backendId === eq.typeId);
                const typeIcon = type?.label?.charAt(0).toUpperCase() || '?';
                L.marker([eq.lat, eq.lon], {
                    icon: L.divIcon({
                        className: 'equipment-marker',
                        html: `<div style="background: #8A33A6; width: 30px; height: 30px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center;"><span style="color: white; font-size: 14px; font-weight: bold;">${typeIcon}</span></div>`,
                        iconSize: [30, 30],
                        iconAnchor: [15, 15]
                    })
                }).addTo(map).bindPopup(`<strong>${type?.label || 'Équipment'}</strong><br>Quantité: ${eq.quantity}`);
            });
        });
    }, [map, pois, equipments, frontendTypes]);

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
