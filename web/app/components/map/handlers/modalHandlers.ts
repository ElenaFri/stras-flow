const API_BASE_URL = 'http://localhost:4000/api';

export interface ModalHandlersParams {
    poiModal: any;
    setPOIModal: React.Dispatch<React.SetStateAction<any>>;
    equipmentModal: any;
    setEquipmentModal: React.Dispatch<React.SetStateAction<any>>;
    setCurrentPOI: React.Dispatch<React.SetStateAction<any>>;
    setShowConfirmationPopup: React.Dispatch<React.SetStateAction<boolean>>;
    setIsPlacementMode: React.Dispatch<React.SetStateAction<boolean>>;
    currentPOIMarkerRef: React.MutableRefObject<any>;
    poiMarkersRef: React.MutableRefObject<any[]>;
    isPlacementModeRef: React.MutableRefObject<boolean>;
    leafletRef: React.MutableRefObject<any>;
    mapInstance: any;
    saveEquipment: (equipmentModal: any, currentPOI: any) => Promise<boolean>;
}

export const createModalHandlers = (params: ModalHandlersParams) => {
    const {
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
        saveEquipment
    } = params;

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
                const poi: any = {
                    id: poiCreated.id,
                    name: poiCreated.name,
                    address: poiCreated.address,
                    lat: poiCreated.lat,
                    lon: poiCreated.lon
                };
                setCurrentPOI(poi);

                // Fermer le modal POI et désactiver le mode placement
                setPOIModal({
                    isOpen: false,
                    coordinates: null,
                    name: "",
                    address: "",
                    comment: ""
                });
                setIsPlacementMode(false);
                isPlacementModeRef.current = false;
                if (mapInstance) {
                    const container = mapInstance.getContainer();
                    container.style.cursor = '';
                }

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

                    setEquipmentModal({
                        isOpen: true,
                        coordinates: null, // Pas de coordonnées, l'utilisateur doit cliquer sur la carte
                        type: "",
                        quantity: 1,
                        poiScreenPosition: point ? { x: point.x, y: point.y } : undefined
                    });
                });

                currentPOIMarkerRef.current = poiMarker;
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

    const handleEquipmentSubmit = async (currentPOI: any) => {
        await saveEquipment(equipmentModal, currentPOI);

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

    const handleRequestCoordinates = () => {
        setEquipmentModal((prev: any) => ({
            ...prev,
            isWaitingForCoordinates: true
        }));

        // Activer automatiquement le mode placement
        if (!isPlacementModeRef.current) {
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

    return {
        handlePOISubmit,
        handlePOICancel,
        handleEquipmentSubmit,
        handleEquipmentCancel,
        handleConfirmAddAnother,
        handleConfirmFinish,
        handleRequestCoordinates,
        togglePlacementMode
    };
};
