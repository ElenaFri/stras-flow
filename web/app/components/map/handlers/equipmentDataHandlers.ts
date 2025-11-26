import type { Equipment, BackendEquipment, FrontendEquipmentType, EquipmentType } from '../types';

const API_BASE_URL = 'http://localhost:4000/api';

export interface EquipmentDataHandlersParams {
    equipmentTypes: FrontendEquipmentType[];
    setEquipmentTypes: React.Dispatch<React.SetStateAction<FrontendEquipmentType[]>>;
    setEquipments: React.Dispatch<React.SetStateAction<Equipment[]>>;
    setEquipmentModal: React.Dispatch<React.SetStateAction<any>>;
    equipmentMarkersRef: React.MutableRefObject<any[]>;
    leafletRef: React.MutableRefObject<any>;
    mapInstance: any;
    currentPOIMarkerRef: React.MutableRefObject<any>;
}

export const createEquipmentDataHandlers = (params: EquipmentDataHandlersParams) => {
    const {
        equipmentTypes,
        setEquipmentTypes,
        setEquipments,
        setEquipmentModal,
        equipmentMarkersRef,
        leafletRef,
        mapInstance,
        currentPOIMarkerRef
    } = params;

    const loadEquipmentTypes = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/types`);
            if (response.ok) {
                const types: EquipmentType[] = await response.json();
                const frontendTypes: FrontendEquipmentType[] = types.map(t => ({
                    value: t.name.toLowerCase().replace(/\s+/g, '_').replace(/[']/g, '').replace(/[éèê]/g, 'e'),
                    label: t.name,
                    backendId: t.id,
                    backendName: t.name
                }));
                setEquipmentTypes(frontendTypes);

                // Définir le type par défaut si le modal n'a pas encore de type
                if (frontendTypes.length > 0) {
                    setEquipmentModal((prev: any) => ({ ...prev, type: frontendTypes[0].value }));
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
            timestamp: be.createdAt,
            poiId: be.poiId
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

    const saveEquipment = async (
        equipmentModal: any,
        currentPOI: any
    ): Promise<boolean> => {
        if (!equipmentModal.coordinates || !equipmentModal.type || !currentPOI) return false;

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
                setEquipments(prev => {
                    const updated = [...prev, newEquipment];
                    
                    // Mettre à jour le tooltip du POI avec le nouveau compte
                    if (currentPOIMarkerRef?.current && currentPOI) {
                        try {
                            // Compter les équipements pour ce POI dans le state mis à jour
                            const equipmentCount = updated.filter(eq => eq.poiId === currentPOI.id).length;
                            const tooltipContent = `${currentPOI.name} (${equipmentCount} équip.)`;
                            if (currentPOIMarkerRef.current.setTooltipContent) {
                                currentPOIMarkerRef.current.setTooltipContent(tooltipContent);
                            }
                            // Mettre à jour aussi le popup si ouvert
                            if (currentPOIMarkerRef.current.getPopup) {
                                const popup = currentPOIMarkerRef.current.getPopup();
                                if (popup) {
                                    popup.setContent(tooltipContent);
                                }
                            }
                        } catch (e) {
                            // Ignorer les erreurs de mise à jour du tooltip
                        }
                    }
                    
                    return updated;
                });

                // Recharger les équipements pour mettre à jour l'affichage
                await loadEquipments();
                return true;
            } else {
                const errorText = await response.text();
                console.error('Erreur lors de la sauvegarde:', errorText);
                alert('Erreur lors de l\'ajout de l\'équipement');
                return false;
            }
        } catch (error) {
            console.error('Erreur lors de la sauvegarde:', error);
            alert('Erreur lors de l\'ajout de l\'équipement');
            return false;
        }
    };

    return {
        loadEquipmentTypes,
        loadEquipments,
        saveEquipment,
        mapBackendToFrontend
    };
};
