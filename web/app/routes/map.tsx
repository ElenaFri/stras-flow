import { useEffect, useState } from "react";
import type { FeatureCollection, Geometry, GeoJsonProperties } from "geojson";
import osmtogeojson from "osmtogeojson";
import { SearchBar } from "~/components/map/SearchBar";
import { POIModal as POIModalComponent } from "~/components/map/POIModal";
import { EquipmentModal as EquipmentModalComponent } from "~/components/map/EquipmentModal";
import { ConfirmationPopup } from "~/components/map/ConfirmationPopup";
import { LoadingScreen } from "~/components/map/LoadingScreen";
import { PlacementModeButton } from "~/components/map/PlacementModeButton";
import { MapControls } from "~/components/map/MapControls";
import type { Equipment, BackendEquipment, EquipmentType, FrontendEquipmentType, POI } from "~/components/map/types";
import { API_BASE_URL } from "~/components/map/constants";
import { findNearestAddress } from "~/components/map/utils/reverseGeocoding";
import { addTextAlongPath, removeTextFromPath } from "~/components/map/utils/svgHelpers";
import {
    useMapInitialization,
    useOSMData,
    usePOIManagement,
    useEquipmentManagement,
    useSearchFunctionality,
    usePlacementMode
} from "~/components/map/hooks";
import { createPOIHandlers, createOSMHandlers, createSearchHandlers } from "~/components/map/handlers";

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
    // Utilisation des hooks personnalisés
    const { 
        mapRef, 
        loading, 
        setLoading, 
        loadingProgress, 
        setLoadingProgress, 
        mapInstance, 
        setMapInstance, 
        leafletRef, 
        tileLayerRef 
    } = useMapInitialization();
    
    const { localDatabase, osmFeaturesRef } = useOSMData();
    
    const {
        currentPOI,
        setCurrentPOI,
        poiModal,
        setPOIModal,
        currentPOIRef,
        currentPOIMarkerRef,
        poiMarkersRef
    } = usePOIManagement();
    
    const {
        setEquipments,
        equipmentTypes,
        setEquipmentTypes,
        equipmentModal,
        setEquipmentModal,
        showConfirmationPopup,
        setShowConfirmationPopup,
        equipmentModalRef,
        equipmentMarkersRef
    } = useEquipmentManagement();
    
    const { 
        searchTerm, 
        setSearchTerm, 
        searchMarkersRef 
    } = useSearchFunctionality();
    
    const { 
        isPlacementMode, 
        setIsPlacementMode, 
        isPlacementModeRef 
    } = usePlacementMode();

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
    // Créer les handlers
    const { loadAllPOIs } = createPOIHandlers({
        leafletRef,
        poiMarkersRef,
        setCurrentPOI,
        setEquipmentModal
    });

    // Fonctions helper pour afficher le texte le long des chemins (solution SVG native)
    // Créer le handler OSM
    const { loadOSMData } = createOSMHandlers({
        osmFeaturesRef,
        localDatabase,
        leafletRef,
        setLoadingProgress,
        addTextAlongPath,
        removeTextFromPath
    });

    // Note: addTextAlongPath et removeTextFromPath sont importés depuis utils/svgHelpers
    // Note: loadOSMData est maintenant défini via createOSMHandlers ci-dessus

    // Créer le handler de recherche
    const { handleSearch, handleClearSearch } = createSearchHandlers({
        searchTerm,
        mapInstance,
        leafletRef,
        localDatabase,
        osmFeaturesRef,
        searchMarkersRef,
        setPOIModal
    });

    // Note: handleSearch et handleClearSearch sont définis via createSearchHandlers ci-dessus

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

    // Note: handleClearSearch est défini via createSearchHandlers ci-dessus (avec modifications pour setSearchTerm)
    const handleClearSearchWithReset = () => {
        setSearchTerm("");
        handleClearSearch();
    };

    return (
        <div style={{ height: "100vh", width: "100%", position: "relative" }}>
            {!loading && (
                <SearchBar
                    searchTerm={searchTerm}
                    onSearchChange={setSearchTerm}
                    onSubmit={handleSearch}
                    onClear={handleClearSearchWithReset}
                />
            )}

            {/* Bouton de basculement mode placement */}
            {!loading && (
                <PlacementModeButton 
                    isPlacementMode={isPlacementMode} 
                    onToggle={togglePlacementMode} 
                />
            )}

            {/* Indicateur de chargement avec progression */}
            {loading && <LoadingScreen loadingProgress={loadingProgress} />}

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
                <MapControls mapInstance={mapInstance} />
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