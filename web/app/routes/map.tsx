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
import { 
    createPOIHandlers, 
    createOSMHandlers, 
    createSearchHandlers,
    createEquipmentDataHandlers,
    createModalHandlers 
} from "~/components/map/handlers";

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

                // Ajouter les contrôles de zoom après le chargement
                L.control.zoom({ position: 'topleft' }).addTo(map);

                // Masquer l'écran de chargement dès que la carte et OSM sont prêts
                setLoading(false);

                // Charger tous les POIs existants en arrière-plan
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

    // Créer les handlers de données d'équipement
    const { loadEquipmentTypes, loadEquipments, saveEquipment: saveEquipmentHandler } = createEquipmentDataHandlers({
        equipmentTypes,
        setEquipmentTypes,
        setEquipments,
        setEquipmentModal,
        equipmentMarkersRef,
        leafletRef,
        mapInstance
    });

    // Créer les handlers de modaux
    const {
        handlePOISubmit,
        handlePOICancel,
        handleEquipmentSubmit: handleEquipmentSubmitBase,
        handleEquipmentCancel,
        handleConfirmAddAnother,
        handleConfirmFinish,
        handleRequestCoordinates,
        togglePlacementMode
    } = createModalHandlers({
        poiModal,
        setPOIModal,
        equipmentModal,
        setEquipmentModal,
        setCurrentPOI,
        setShowConfirmationPopup,
        setIsPlacementMode,
        currentPOIMarkerRef,
        poiMarkersRef,
        isPlacementModeRef,
        leafletRef,
        mapInstance,
        saveEquipment: (eqModal: any, poi: any) => saveEquipmentHandler(eqModal, poi)
    });

    // Wrapper pour handleEquipmentSubmit qui passe currentPOI
    const handleEquipmentSubmit = () => handleEquipmentSubmitBase(currentPOI);

    /* ANCIENNE IMPLEMENTATION - Maintenant dans equipmentDataHandlers.ts et modalHandlers.ts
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

    */ // FIN DU CODE COMMENTÉ - Maintenant dans les handlers

    // Charger les types d'équipements au démarrage
    useEffect(() => {
        loadEquipmentTypes();
    }, []);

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
            {loading && (
                <div style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: "white",
                    zIndex: 9999,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                }}>
                    <LoadingScreen loadingProgress={loadingProgress} />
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