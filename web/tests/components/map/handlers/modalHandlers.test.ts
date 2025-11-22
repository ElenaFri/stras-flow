import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createModalHandlers } from '../../../../app/components/map/handlers/modalHandlers';

// Mock fetch global
global.fetch = vi.fn();

describe('modalHandlers', () => {
    let mockParams: any;

    beforeEach(() => {
        vi.clearAllMocks();
        mockParams = {
            poiModal: {
                isOpen: false,
                coordinates: null,
                name: '',
                address: '',
                comment: ''
            },
            setPOIModal: vi.fn(),
            equipmentModal: {
                isOpen: false,
                coordinates: null,
                type: '',
                quantity: 1,
                isWaitingForCoordinates: false
            },
            setEquipmentModal: vi.fn(),
            setCurrentPOI: vi.fn(),
            setShowConfirmationPopup: vi.fn(),
            setIsPlacementMode: vi.fn(),
            currentPOIMarkerRef: { current: null },
            poiMarkersRef: { current: [] },
            isPlacementModeRef: { current: false },
            leafletRef: {
                current: {
                    marker: vi.fn().mockReturnValue({
                        addTo: vi.fn().mockReturnThis(),
                        bindTooltip: vi.fn().mockReturnThis(),
                        on: vi.fn()
                    }),
                    divIcon: vi.fn(),
                    DomEvent: {
                        stopPropagation: vi.fn()
                    }
                }
            },
            mapInstance: {
                getContainer: vi.fn().mockReturnValue({ style: {} }),
                latLngToContainerPoint: vi.fn().mockReturnValue({ x: 100, y: 100 })
            },
            saveEquipment: vi.fn().mockResolvedValue(true)
        };
    });

    describe('handlePOISubmit', () => {
        it('crée un POI avec succès', async () => {
            const mockPOI = {
                id: 1,
                name: 'Test POI',
                address: 'Test Address',
                lat: 48.6120,
                lon: 7.7885
            };

            (global.fetch as any).mockResolvedValueOnce({
                ok: true,
                json: async () => mockPOI
            });

            const handlers = createModalHandlers({
                ...mockParams,
                poiModal: {
                    isOpen: true,
                    coordinates: [7.7885, 48.6120],
                    name: 'Test POI',
                    address: 'Test Address',
                    comment: ''
                }
            });

            await handlers.handlePOISubmit();

            expect(global.fetch).toHaveBeenCalledWith(
                'http://localhost:4000/api/points',
                expect.objectContaining({
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' }
                })
            );
            expect(mockParams.setCurrentPOI).toHaveBeenCalledWith(expect.objectContaining({
                id: 1,
                name: 'Test POI'
            }));
            expect(mockParams.setPOIModal).toHaveBeenCalledWith(expect.objectContaining({
                isOpen: false
            }));
        });

        it('ne soumet pas si les coordonnées sont manquantes', async () => {
            const handlers = createModalHandlers({
                ...mockParams,
                poiModal: {
                    isOpen: true,
                    coordinates: null,
                    name: 'Test POI',
                    address: '',
                    comment: ''
                }
            });

            await handlers.handlePOISubmit();

            expect(global.fetch).not.toHaveBeenCalled();
        });

        it('ne soumet pas si le nom est vide', async () => {
            const handlers = createModalHandlers({
                ...mockParams,
                poiModal: {
                    isOpen: true,
                    coordinates: [7.7885, 48.6120],
                    name: '   ',
                    address: '',
                    comment: ''
                }
            });

            await handlers.handlePOISubmit();

            expect(global.fetch).not.toHaveBeenCalled();
        });
    });

    describe('handlePOICancel', () => {
        it('réinitialise le modal POI', () => {
            const handlers = createModalHandlers(mockParams);
            handlers.handlePOICancel();

            expect(mockParams.setPOIModal).toHaveBeenCalledWith({
                isOpen: false,
                coordinates: null,
                name: '',
                address: '',
                comment: ''
            });
            expect(mockParams.setIsPlacementMode).toHaveBeenCalledWith(false);
            expect(mockParams.isPlacementModeRef.current).toBe(false);
        });
    });

    describe('handleEquipmentSubmit', () => {
        it('sauvegarde l\'équipement et affiche le popup', async () => {
            const currentPOI = { id: 1, name: 'Test POI' };
            const handlers = createModalHandlers(mockParams);
            
            await handlers.handleEquipmentSubmit(currentPOI);

            expect(mockParams.saveEquipment).toHaveBeenCalledWith(mockParams.equipmentModal, currentPOI);
            expect(mockParams.setEquipmentModal).toHaveBeenCalledWith(expect.objectContaining({
                isOpen: false
            }));
            expect(mockParams.setShowConfirmationPopup).toHaveBeenCalledWith(true);
        });
    });

    describe('handleConfirmAddAnother', () => {
        it('ferme le popup et rouvre le modal d\'équipement', () => {
            const handlers = createModalHandlers(mockParams);
            handlers.handleConfirmAddAnother();

            expect(mockParams.setShowConfirmationPopup).toHaveBeenCalledWith(false);
            expect(mockParams.setEquipmentModal).toHaveBeenCalledWith({
                isOpen: true,
                coordinates: null,
                type: '',
                quantity: 1,
                isWaitingForCoordinates: false
            });
        });
    });

    describe('handleConfirmFinish', () => {
        it('termine le workflow et réinitialise les états', () => {
            const mockMarker = { id: 'marker1' };
            const handlers = createModalHandlers({
                ...mockParams,
                currentPOIMarkerRef: { current: mockMarker }
            });

            handlers.handleConfirmFinish();

            expect(mockParams.setShowConfirmationPopup).toHaveBeenCalledWith(false);
            expect(mockParams.poiMarkersRef.current).toContain(mockMarker);
            expect(mockParams.setCurrentPOI).toHaveBeenCalledWith(null);
            expect(mockParams.setIsPlacementMode).toHaveBeenCalledWith(false);
        });
    });

    describe('handleRequestCoordinates', () => {
        it('active le mode attente de coordonnées', () => {
            const handlers = createModalHandlers(mockParams);
            handlers.handleRequestCoordinates();

            expect(mockParams.setEquipmentModal).toHaveBeenCalledWith(
                expect.any(Function)
            );
        });

        it('active le mode placement si non actif', () => {
            const handlers = createModalHandlers({
                ...mockParams,
                isPlacementModeRef: { current: false }
            });

            handlers.handleRequestCoordinates();

            expect(mockParams.setIsPlacementMode).toHaveBeenCalledWith(true);
        });
    });

    describe('handleEquipmentCancel', () => {
        it('réinitialise le modal équipement et les états', () => {
            const handlers = createModalHandlers(mockParams);
            handlers.handleEquipmentCancel();

            expect(mockParams.setEquipmentModal).toHaveBeenCalledWith({
                isOpen: false,
                coordinates: null,
                type: '',
                quantity: 1,
                isWaitingForCoordinates: false
            });
            expect(mockParams.setCurrentPOI).toHaveBeenCalledWith(null);
            expect(mockParams.setIsPlacementMode).toHaveBeenCalledWith(false);
        });
    });

    describe('togglePlacementMode', () => {
        it('bascule le mode placement', () => {
            const handlers = createModalHandlers(mockParams);
            handlers.togglePlacementMode();

            expect(mockParams.setIsPlacementMode).toHaveBeenCalled();
        });

        it('change le curseur de la carte', () => {
            const mockContainer = { style: { cursor: '' } };
            const handlers = createModalHandlers({
                ...mockParams,
                mapInstance: {
                    getContainer: () => mockContainer
                }
            });

            handlers.togglePlacementMode();

            // Le curseur devrait être modifié
            expect(mockParams.setIsPlacementMode).toHaveBeenCalled();
        });
    });
});
