import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createPOIHandlers } from '../../../../app/components/map/handlers/poiHandlersold';

describe('poiHandlers', () => {
    let mockParams: any;
    let mockMap: any;

    beforeEach(() => {
        vi.clearAllMocks();

        const mockMarker = {
            addTo: vi.fn().mockReturnThis(),
            bindTooltip: vi.fn().mockReturnThis(),
            on: vi.fn().mockReturnThis(),
            remove: vi.fn()
        };

        mockMap = {
            latLngToContainerPoint: vi.fn().mockReturnValue({ x: 100, y: 150 })
        };

        mockParams = {
            leafletRef: {
                current: {
                    marker: vi.fn(() => mockMarker),
                    divIcon: vi.fn(() => ({})),
                    DomEvent: {
                        stopPropagation: vi.fn()
                    }
                }
            },
            poiMarkersRef: { current: [] },
            currentPOIMarkerRef: { current: null },
            setCurrentPOI: vi.fn(),
            setEquipmentModal: vi.fn()
        };
    });

    describe('loadAllPOIs', () => {
        it('charge et affiche tous les POIs avec succès', async () => {
            const mockPOIs = [
                {
                    id: 1,
                    name: 'Place Kléber',
                    address: 'Place Kléber, Strasbourg',
                    lat: 48.5839,
                    lon: 7.7455,
                    equipments: [{ id: 1, type: 'barriere' }]
                },
                {
                    id: 2,
                    name: 'Cathédrale',
                    address: 'Place de la Cathédrale',
                    lat: 48.5816,
                    lon: 7.7507,
                    equipments: []
                }
            ];

            global.fetch = vi.fn().mockResolvedValue({
                ok: true,
                json: async () => mockPOIs
            });

            const handlers = createPOIHandlers(mockParams);
            await handlers.loadAllPOIs(mockMap);

            expect(global.fetch).toHaveBeenCalledWith('http://localhost:4000/api/points');
            expect(mockParams.leafletRef.current.marker).toHaveBeenCalledTimes(2);
            expect(mockParams.leafletRef.current.divIcon).toHaveBeenCalledTimes(2);
            expect(mockParams.poiMarkersRef.current.length).toBe(2);
        });

        it('crée des marqueurs avec le bon tooltip', async () => {
            const mockPOIs = [
                {
                    id: 1,
                    name: 'Test POI',
                    lat: 48.5839,
                    lon: 7.7455,
                    equipments: [{ id: 1 }, { id: 2 }, { id: 3 }]
                }
            ];

            const mockMarker = {
                addTo: vi.fn().mockReturnThis(),
                bindTooltip: vi.fn().mockReturnThis(),
                on: vi.fn().mockReturnThis(),
                remove: vi.fn()
            };

            mockParams.leafletRef.current.marker = vi.fn(() => mockMarker);

            global.fetch = vi.fn().mockResolvedValue({
                ok: true,
                json: async () => mockPOIs
            });

            const handlers = createPOIHandlers(mockParams);
            await handlers.loadAllPOIs(mockMap);

            expect(mockMarker.bindTooltip).toHaveBeenCalledWith(
                'Test POI (3 équip.)',
                expect.any(Object)
            );
        });

        it('affiche 0 équipement si le POI n\'a pas d\'équipements', async () => {
            const mockPOIs = [
                {
                    id: 1,
                    name: 'POI Sans Équipements',
                    lat: 48.5839,
                    lon: 7.7455
                }
            ];

            const mockMarker = {
                addTo: vi.fn().mockReturnThis(),
                bindTooltip: vi.fn().mockReturnThis(),
                on: vi.fn().mockReturnThis(),
                remove: vi.fn()
            };

            mockParams.leafletRef.current.marker = vi.fn(() => mockMarker);

            global.fetch = vi.fn().mockResolvedValue({
                ok: true,
                json: async () => mockPOIs
            });

            const handlers = createPOIHandlers(mockParams);
            await handlers.loadAllPOIs(mockMap);

            expect(mockMarker.bindTooltip).toHaveBeenCalledWith(
                'POI Sans Équipements (0 équip.)',
                expect.any(Object)
            );
        });

        it('supprime les anciens marqueurs avant d\'en créer de nouveaux', async () => {
            const oldMarker1 = { remove: vi.fn() };
            const oldMarker2 = { remove: vi.fn() };
            mockParams.poiMarkersRef.current = [oldMarker1, oldMarker2];

            const mockPOIs = [
                {
                    id: 1,
                    name: 'Nouveau POI',
                    lat: 48.5839,
                    lon: 7.7455
                }
            ];

            global.fetch = vi.fn().mockResolvedValue({
                ok: true,
                json: async () => mockPOIs
            });

            const handlers = createPOIHandlers(mockParams);
            await handlers.loadAllPOIs(mockMap);

            expect(oldMarker1.remove).toHaveBeenCalled();
            expect(oldMarker2.remove).toHaveBeenCalled();
            expect(mockParams.poiMarkersRef.current.length).toBe(1);
        });

        it('configure le clic sur le marqueur pour ouvrir le modal équipement', async () => {
            const mockPOIs = [
                {
                    id: 1,
                    name: 'Test POI',
                    address: 'Test Address',
                    lat: 48.5839,
                    lon: 7.7455
                }
            ];

            let onClickCallback: any;
            const mockMarker = {
                addTo: vi.fn().mockReturnThis(),
                bindTooltip: vi.fn().mockReturnThis(),
                on: vi.fn((event, callback) => {
                    if (event === 'click') onClickCallback = callback;
                    return mockMarker;
                }),
                remove: vi.fn()
            };

            mockParams.leafletRef.current.marker = vi.fn(() => mockMarker);

            global.fetch = vi.fn().mockResolvedValue({
                ok: true,
                json: async () => mockPOIs
            });

            const handlers = createPOIHandlers(mockParams);
            await handlers.loadAllPOIs(mockMap);

            // Simuler un clic sur le marqueur
            expect(onClickCallback).toBeDefined();
            onClickCallback({ target: mockMarker });

            expect(mockParams.leafletRef.current.DomEvent.stopPropagation).toHaveBeenCalled();
            expect(mockParams.setCurrentPOI).toHaveBeenCalledWith({
                id: 1,
                name: 'Test POI',
                address: 'Test Address',
                lat: 48.5839,
                lon: 7.7455
            });
            expect(mockParams.setEquipmentModal).toHaveBeenCalledWith({
                isOpen: true,
                coordinates: null,
                type: "",
                quantity: 1,
                isWaitingForCoordinates: false,
                poiScreenPosition: { x: 100, y: 150 }
            });
        });

        it('gère les erreurs de chargement des POIs', async () => {
            const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => { });

            global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

            const handlers = createPOIHandlers(mockParams);
            await handlers.loadAllPOIs(mockMap);

            expect(consoleErrorSpy).toHaveBeenCalledWith(
                'Erreur lors du chargement des POIs:',
                expect.any(Error)
            );

            consoleErrorSpy.mockRestore();
        });

        it('ne fait rien si la réponse n\'est pas ok', async () => {
            global.fetch = vi.fn().mockResolvedValue({
                ok: false,
                status: 404
            });

            const handlers = createPOIHandlers(mockParams);
            await handlers.loadAllPOIs(mockMap);

            expect(mockParams.leafletRef.current.marker).not.toHaveBeenCalled();
            expect(mockParams.poiMarkersRef.current.length).toBe(0);
        });
    });
});
