import { describe, it, expect, vi, beforeEach } from 'vitest';
import { loader } from '../../app/routes/eventsDetails.$eventId';

global.fetch = vi.fn();

describe('eventsDetails.$eventId.tsx - loader', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('Chargement des détails d\'événement', () => {
        it('charge les données d\'un événement existant', async () => {
            const mockEvent = {
                id: 1,
                title: 'Festival 2025',
                startDate: '2025-06-15',
                endDate: '2025-06-20',
                teams: [
                    { id: 1, number: 1, name: 'Équipe A', users: [] }
                ],
                geometries: [
                    {
                        id: 1,
                        points: [
                            { id: 1, name: 'POI 1', lat: 48.5, lon: 7.7, address: '', comment: '' }
                        ]
                    }
                ]
            };

            const mockEquipments = [
                { id: 1, poiId: 1, elements: 2, elementLength: 1.5, type: { id: 1, name: 'Barrière' } },
                { id: 2, poiId: 2, elements: 1, elementLength: null, type: { id: 2, name: 'Cône' } }
            ];

            (global.fetch as any).mockImplementation((url: string) => {
                if (url.includes('/events/')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => mockEvent
                    });
                }
                if (url.includes('/equipments')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => mockEquipments
                    });
                }
            });

            const result = await loader({ params: { eventId: '1' }, request: new Request('http://localhost:3000'), context: {}, unstable_pattern: '' } as any);

            expect(result.event).toEqual(mockEvent);
            expect(result.pois).toHaveLength(1);
            expect(result.pois[0].name).toBe('POI 1');
            expect(result.equipments).toHaveLength(1); // Seul l'équipement du POI 1
            expect(result.equipments[0].poiId).toBe(1);
        });

        it('fait deux appels API en parallèle', async () => {
            (global.fetch as any).mockImplementation((url: string) => {
                if (url.includes('/events/')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => ({
                            id: 1,
                            title: 'Test',
                            startDate: '2025-01-01',
                            endDate: '2025-01-02',
                            teams: [],
                            geometries: []
                        })
                    });
                }
                if (url.includes('/equipments')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => []
                    });
                }
            });

            await loader({ params: { eventId: '1' }, request: new Request('http://localhost:3000'), context: {}, unstable_pattern: '' } as any);

            expect(global.fetch).toHaveBeenCalledTimes(2);
            expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('/events/1'));
            expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('/equipments'));
        });

        it('extrait les POIs de toutes les géométries', async () => {
            const mockEvent = {
                id: 1,
                title: 'Test',
                startDate: '2025-01-01',
                endDate: '2025-01-02',
                teams: [],
                geometries: [
                    {
                        id: 1,
                        points: [
                            { id: 1, name: 'POI 1', lat: 48.5, lon: 7.7 },
                            { id: 2, name: 'POI 2', lat: 48.6, lon: 7.8 }
                        ]
                    },
                    {
                        id: 2,
                        points: [
                            { id: 3, name: 'POI 3', lat: 48.7, lon: 7.9 }
                        ]
                    }
                ]
            };

            (global.fetch as any).mockImplementation((url: string) => {
                if (url.includes('/events/')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => mockEvent
                    });
                }
                if (url.includes('/equipments')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => []
                    });
                }
            });

            const result = await loader({ params: { eventId: '1' }, request: new Request('http://localhost:3000'), context: {}, unstable_pattern: '' } as any);

            expect(result.pois).toHaveLength(3);
            expect(result.pois.map((p: any) => p.name)).toEqual(['POI 1', 'POI 2', 'POI 3']);
        });

        it('filtre les équipements par POI de l\'événement', async () => {
            const mockEvent = {
                id: 1,
                title: 'Test',
                startDate: '2025-01-01',
                endDate: '2025-01-02',
                teams: [],
                geometries: [
                    {
                        id: 1,
                        points: [
                            { id: 1, name: 'POI 1', lat: 48.5, lon: 7.7 },
                            { id: 2, name: 'POI 2', lat: 48.6, lon: 7.8 }
                        ]
                    }
                ]
            };

            const mockEquipments = [
                { id: 1, poiId: 1, elements: 2 },
                { id: 2, poiId: 2, elements: 1 },
                { id: 3, poiId: 999, elements: 3 } // POI inexistant
            ];

            (global.fetch as any).mockImplementation((url: string) => {
                if (url.includes('/events/')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => mockEvent
                    });
                }
                if (url.includes('/equipments')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => mockEquipments
                    });
                }
            });

            const result = await loader({ params: { eventId: '1' }, request: new Request('http://localhost:3000'), context: {}, unstable_pattern: '' } as any);

            expect(result.equipments).toHaveLength(2);
            expect(result.equipments.map((e: any) => e.id)).toEqual([1, 2]);
        });

        it('initialise teams à un tableau vide si absent', async () => {
            const mockEvent = {
                id: 1,
                title: 'Test',
                startDate: '2025-01-01',
                endDate: '2025-01-02',
                // teams absent
                geometries: []
            };

            (global.fetch as any).mockImplementation((url: string) => {
                if (url.includes('/events/')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => mockEvent
                    });
                }
                if (url.includes('/equipments')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => []
                    });
                }
            });

            const result = await loader({ params: { eventId: '1' }, request: new Request('http://localhost:3000'), context: {}, unstable_pattern: '' } as any);

            expect(result.event.teams).toEqual([]);
        });

        it('gère un événement sans géométries', async () => {
            const mockEvent = {
                id: 1,
                title: 'Test',
                startDate: '2025-01-01',
                endDate: '2025-01-02',
                teams: [],
                geometries: []
            };

            (global.fetch as any).mockImplementation((url: string) => {
                if (url.includes('/events/')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => mockEvent
                    });
                }
                if (url.includes('/equipments')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => []
                    });
                }
            });

            const result = await loader({ params: { eventId: '1' }, request: new Request('http://localhost:3000'), context: {}, unstable_pattern: '' } as any);

            expect(result.pois).toEqual([]);
            expect(result.equipments).toEqual([]);
        });
    });

    describe('Gestion des erreurs', () => {
        it('lance une erreur si l\'événement n\'existe pas', async () => {
            (global.fetch as any).mockImplementation((url: string) => {
                if (url.includes('/events/')) {
                    return Promise.resolve({
                        ok: false,
                        status: 404
                    });
                }
            });

            await expect(
                loader({ params: { eventId: '999' }, request: new Request('http://localhost:3000'), context: {}, unstable_pattern: '' } as any)
            ).rejects.toThrow('Événement non trouvé');
        });

        it('gère une erreur API sur les équipements', async () => {
            const mockEvent = {
                id: 1,
                title: 'Test',
                startDate: '2025-01-01',
                endDate: '2025-01-02',
                teams: [],
                geometries: []
            };

            (global.fetch as any).mockImplementation((url: string) => {
                if (url.includes('/events/')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => mockEvent
                    });
                }
                if (url.includes('/equipments')) {
                    return Promise.resolve({
                        ok: false,
                        status: 500
                    });
                }
            });

            const result = await loader({ params: { eventId: '1' }, request: new Request('http://localhost:3000'), context: {}, unstable_pattern: '' } as any);

            // L'erreur sur les équipements ne doit pas bloquer le chargement
            expect(result.event).toEqual(mockEvent);
            expect(result.equipments).toEqual([]);
        });
    });

    describe('Calcul des statistiques', () => {
        it('compte le nombre de POIs', async () => {
            const mockEvent = {
                id: 1,
                title: 'Test',
                startDate: '2025-01-01',
                endDate: '2025-01-02',
                teams: [],
                geometries: [
                    {
                        id: 1,
                        points: [
                            { id: 1, name: 'POI 1', lat: 48.5, lon: 7.7 },
                            { id: 2, name: 'POI 2', lat: 48.6, lon: 7.8 },
                            { id: 3, name: 'POI 3', lat: 48.7, lon: 7.9 }
                        ]
                    }
                ]
            };

            (global.fetch as any).mockImplementation((url: string) => {
                if (url.includes('/events/')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => mockEvent
                    });
                }
                if (url.includes('/equipments')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => []
                    });
                }
            });

            const result = await loader({ params: { eventId: '1' }, request: new Request('http://localhost:3000'), context: {}, unstable_pattern: '' } as any);

            expect(result.pois.length).toBe(3);
        });

        it('compte le nombre d\'équipements', async () => {
            const mockEvent = {
                id: 1,
                title: 'Test',
                startDate: '2025-01-01',
                endDate: '2025-01-02',
                teams: [],
                geometries: [
                    {
                        id: 1,
                        points: [
                            { id: 1, name: 'POI 1', lat: 48.5, lon: 7.7 }
                        ]
                    }
                ]
            };

            const mockEquipments = [
                { id: 1, poiId: 1, elements: 5 },
                { id: 2, poiId: 1, elements: 3 }
            ];

            (global.fetch as any).mockImplementation((url: string) => {
                if (url.includes('/events/')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => mockEvent
                    });
                }
                if (url.includes('/equipments')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => mockEquipments
                    });
                }
            });

            const result = await loader({ params: { eventId: '1' }, request: new Request('http://localhost:3000'), context: {}, unstable_pattern: '' } as any);

            expect(result.equipments.length).toBe(2);
            const totalElements = result.equipments.reduce((sum: number, eq: any) => sum + eq.elements, 0);
            expect(totalElements).toBe(8);
        });
    });
});
