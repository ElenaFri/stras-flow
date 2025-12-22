import { describe, it, expect, vi, beforeEach } from 'vitest';
import { loader, clientLoader } from '../../app/routes/map';

// Mock fetch global
global.fetch = vi.fn();

// Mock sessionStorage
const sessionStorageMock = (() => {
    let store: Record<string, string> = {};
    return {
        getItem: (key: string) => store[key] || null,
        setItem: (key: string, value: string) => { store[key] = value; },
        removeItem: (key: string) => { delete store[key]; },
        clear: () => { store = {}; }
    };
})();
Object.defineProperty(window, 'sessionStorage', { value: sessionStorageMock });

describe('map.tsx - clientLoader', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        sessionStorageMock.setItem('authenticated', 'true');
    });

    it('charge les types d\'équipement depuis l\'API', async () => {
        const mockTypes = [
            { id: 1, name: 'Banc' },
            { id: 2, name: 'Poubelle' }
        ];

        (global.fetch as any).mockImplementation((url: string) => {
            if (url.includes('/types')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => mockTypes
                });
            }
            return Promise.resolve({
                ok: true,
                json: async () => []
            });
        });

        const result = await clientLoader({ 
            serverLoader: async () => loader()
        });

        expect(result.equipmentTypes).toEqual(mockTypes);
        expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('/types'));
    });

    it('charge les points d\'intérêt depuis l\'API', async () => {
        const mockPOIs = [
            { id: 1, name: 'POI 1', lat: 48.5, lon: 7.7, address: 'Rue Test', comment: '' }
        ];

        (global.fetch as any).mockImplementation((url: string) => {
            if (url.includes('/points')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => mockPOIs
                });
            }
            return Promise.resolve({
                ok: true,
                json: async () => []
            });
        });

        const result = await clientLoader({ 
            serverLoader: async () => loader()
        });

        expect(result.pois).toEqual(mockPOIs);
        expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('/points'));
    });

    it('charge les équipements depuis l\'API', async () => {
        const mockEquipments = [
            { id: 1, typeId: 1, poiId: 1, quantity: 2, lat: 48.5, lon: 7.7 }
        ];

        (global.fetch as any).mockImplementation((url: string) => {
            if (url.includes('/equipments')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => mockEquipments
                });
            }
            return Promise.resolve({
                ok: true,
                json: async () => []
            });
        });

        const result = await clientLoader({ 
            serverLoader: async () => loader()
        });

        expect(result.equipments).toEqual(mockEquipments);
        expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('/equipments'));
    });

    it('retourne toutes les données en parallèle', async () => {
        const mockTypes = [{ id: 1, name: 'Banc' }];
        const mockPOIs = [{ id: 1, name: 'POI 1', lat: 48.5, lon: 7.7, address: '', comment: '' }];
        const mockEquipments = [{ id: 1, typeId: 1, poiId: 1, quantity: 1, lat: 48.5, lon: 7.7 }];
        const mockEvents = [{ id: 1, name: 'Événement Test', startDate: '2025-01-01', endDate: '2025-01-02', geometries: [] }];

        (global.fetch as any).mockImplementation((url: string) => {
            if (url.includes('/types')) {
                return Promise.resolve({ ok: true, json: async () => mockTypes });
            }
            if (url.includes('/points')) {
                return Promise.resolve({ ok: true, json: async () => mockPOIs });
            }
            if (url.includes('/equipments')) {
                return Promise.resolve({ ok: true, json: async () => mockEquipments });
            }
            if (url.includes('/events')) {
                return Promise.resolve({ ok: true, json: async () => mockEvents });
            }
            return Promise.resolve({ ok: true, json: async () => [] });
        });

        const result = await clientLoader({ 
            serverLoader: async () => loader()
        });

        expect(result).toEqual({
            equipmentTypes: mockTypes,
            pois: mockPOIs,
            equipments: mockEquipments,
            events: mockEvents,
            osmFeatures: null // Ajouté après refactorisation
        });
        expect(global.fetch).toHaveBeenCalledTimes(4);
    });
});
