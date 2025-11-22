import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createEquipmentDataHandlers } from '../../../../app/components/map/handlers/equipmentDataHandlers';

// Mock fetch global
global.fetch = vi.fn();

describe('equipmentDataHandlers', () => {
    let mockParams: any;

    beforeEach(() => {
        vi.clearAllMocks();
        mockParams = {
            equipmentTypes: [
                { value: 'barriere', label: 'Barrière', backendId: 1, backendName: 'Barrière' },
                { value: 'panneau', label: 'Panneau', backendId: 2, backendName: 'Panneau' }
            ],
            setEquipmentTypes: vi.fn(),
            setEquipments: vi.fn(),
            setEquipmentModal: vi.fn(),
            equipmentMarkersRef: { current: [] },
            leafletRef: { current: null },
            mapInstance: null,
            currentPOIMarkerRef: { current: null }
        };
    });

    describe('loadEquipmentTypes', () => {
        it('charge les types d\'équipements depuis l\'API', async () => {
            const mockTypes = [
                { id: 1, name: 'Barrière' },
                { id: 2, name: 'Panneau d\'affichage' }
            ];

            (global.fetch as any).mockResolvedValueOnce({
                ok: true,
                json: async () => mockTypes
            });

            const handlers = createEquipmentDataHandlers(mockParams);
            await handlers.loadEquipmentTypes();

            expect(global.fetch).toHaveBeenCalledWith('http://localhost:4000/api/types');
            expect(mockParams.setEquipmentTypes).toHaveBeenCalledWith([
                { value: 'barriere', label: 'Barrière', backendId: 1, backendName: 'Barrière' },
                { value: 'panneau_daffichage', label: 'Panneau d\'affichage', backendId: 2, backendName: 'Panneau d\'affichage' }
            ]);
        });

        it('gère les erreurs de chargement', async () => {
            (global.fetch as any).mockRejectedValueOnce(new Error('Network error'));

            const handlers = createEquipmentDataHandlers(mockParams);
            await expect(handlers.loadEquipmentTypes()).resolves.not.toThrow();
        });
    });

    describe('loadEquipments', () => {
        it('charge les équipements depuis l\'API', async () => {
            const mockEquipments = [
                {
                    id: 1,
                    type: { name: 'Barrière' },
                    quantity: 5,
                    lon: 7.7885,
                    lat: 48.6120,
                    createdAt: '2024-01-01T00:00:00Z'
                }
            ];

            (global.fetch as any).mockResolvedValueOnce({
                ok: true,
                json: async () => mockEquipments
            });

            const handlers = createEquipmentDataHandlers(mockParams);
            await handlers.loadEquipments();

            expect(global.fetch).toHaveBeenCalledWith('http://localhost:4000/api/equipments');
            expect(mockParams.setEquipments).toHaveBeenCalled();
        });

        it('n\'affiche pas de marqueurs si la carte n\'est pas initialisée', async () => {
            (global.fetch as any).mockResolvedValueOnce({
                ok: true,
                json: async () => []
            });

            const handlers = createEquipmentDataHandlers({ ...mockParams, mapInstance: null });
            await handlers.loadEquipments();

            expect(mockParams.equipmentMarkersRef.current).toHaveLength(0);
        });
    });

    describe('saveEquipment', () => {
        it('sauvegarde un équipement avec succès', async () => {
            const mockEquipmentModal = {
                coordinates: [7.7885, 48.6120],
                type: 'barriere',
                quantity: 3
            };

            const mockCurrentPOI = { id: 1, name: 'Test POI' };

            const mockResponse = {
                id: 1,
                type: { name: 'Barrière' },
                quantity: 3,
                lon: 7.7885,
                lat: 48.6120,
                createdAt: '2024-01-01T00:00:00Z'
            };

            (global.fetch as any)
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                })
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => [mockResponse]
                });

            const handlers = createEquipmentDataHandlers(mockParams);
            const result = await handlers.saveEquipment(mockEquipmentModal, mockCurrentPOI);

            expect(result).toBe(true);
            expect(global.fetch).toHaveBeenCalledWith(
                'http://localhost:4000/api/equipments',
                expect.objectContaining({
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: expect.any(String)
                })
            );
        });

        it('retourne false si les données sont incomplètes', async () => {
            const handlers = createEquipmentDataHandlers(mockParams);
            
            const result1 = await handlers.saveEquipment({ coordinates: null, type: 'barriere', quantity: 1 }, { id: 1 });
            expect(result1).toBe(false);

            const result2 = await handlers.saveEquipment({ coordinates: [7.7885, 48.6120], type: '', quantity: 1 }, { id: 1 });
            expect(result2).toBe(false);

            const result3 = await handlers.saveEquipment({ coordinates: [7.7885, 48.6120], type: 'barriere', quantity: 1 }, null);
            expect(result3).toBe(false);
        });

        it('gère les erreurs de sauvegarde', async () => {
            const mockEquipmentModal = {
                coordinates: [7.7885, 48.6120],
                type: 'barriere',
                quantity: 3
            };

            const mockCurrentPOI = { id: 1 };

            (global.fetch as any).mockResolvedValueOnce({
                ok: false,
                text: async () => 'Error'
            });

            const handlers = createEquipmentDataHandlers(mockParams);
            const result = await handlers.saveEquipment(mockEquipmentModal, mockCurrentPOI);

            expect(result).toBe(false);
        });
    });

    describe('mapBackendToFrontend', () => {
        it('mappe correctement un équipement backend vers frontend', () => {
            const backendEquipment = {
                id: 1,
                type: { name: 'Barrière' },
                quantity: 5,
                lon: 7.7885,
                lat: 48.6120,
                createdAt: '2024-01-01T00:00:00Z'
            };

            const handlers = createEquipmentDataHandlers(mockParams);
            const result = handlers.mapBackendToFrontend(backendEquipment);

            expect(result).toEqual({
                id: '1',
                name: 'Barrière',
                type: 'barriere',
                quantity: 5,
                coordinates: [7.7885, 48.6120],
                timestamp: '2024-01-01T00:00:00Z'
            });
        });

        it('utilise le premier type si aucun mapping trouvé', () => {
            const backendEquipment = {
                id: 1,
                type: { name: 'Type Inconnu' },
                quantity: 5,
                lon: 7.7885,
                lat: 48.6120,
                createdAt: '2024-01-01T00:00:00Z'
            };

            const handlers = createEquipmentDataHandlers(mockParams);
            const result = handlers.mapBackendToFrontend(backendEquipment);

            expect(result.type).toBe('barriere');
        });
    });
});
