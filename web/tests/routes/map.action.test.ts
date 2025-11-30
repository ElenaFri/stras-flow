import { describe, it, expect, vi, beforeEach } from 'vitest';
import { action } from '../../app/routes/map';

// Mock fetch global
global.fetch = vi.fn();

describe('map.tsx - action', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (global.fetch as any).mockResolvedValue({
            ok: true,
            json: async () => ({ id: 1 })
        });
    });

    it('gère intent="search" en redirigeant avec le terme de recherche', async () => {
        const formData = new URLSearchParams();
        formData.append('intent', 'search');
        formData.append('search', 'pharmacie');

        const request = new Request('http://localhost:3000/map', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData
        });

        const response = await action({ request, params: {}, context: {} });
        
        expect(response).toBeDefined();
        expect(response?.status).toBe(302); // redirect
        const location = response?.headers.get('Location');
        expect(location).toContain('search=pharmacie');
        expect(location).not.toContain('searchResults'); // Pas de résultats pré-calculés dans l'URL
    });

    it('gère intent="create-poi" en créant un POI via API', async () => {
        const formData = new URLSearchParams();
        formData.append('intent', 'create-poi');
        formData.append('eventId', '1');
        formData.append('name', 'Test POI');
        formData.append('lat', '48.5734');
        formData.append('lon', '7.7521');
        formData.append('address', '1 rue Test');
        formData.append('comment', 'Commentaire test');

        const request = new Request('http://localhost:3000/map?eventId=1', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData
        });

        await action({ request, params: {}, context: {} });

        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining('/points'),
            expect.objectContaining({
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: expect.stringContaining('Test POI')
            })
        );
    });

    it('gère intent="create-equipment" en créant un équipement via API', async () => {
        const formData = new URLSearchParams();
        formData.append('intent', 'create-equipment');
        formData.append('typeId', '1');
        formData.append('poiId', '5');
        formData.append('quantity', '3');
        formData.append('lat', '48.5734');
        formData.append('lon', '7.7521');

        const request = new Request('http://localhost:3000/map', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData
        });

        await action({ request, params: {}, context: {} });

        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining('/equipments'),
            expect.objectContaining({
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            })
        );
    });

    it('gère intent="delete-poi" en supprimant un POI via API', async () => {
        const formData = new URLSearchParams();
        formData.append('intent', 'delete-poi');
        formData.append('poiId', '5');

        const request = new Request('http://localhost:3000/map', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData
        });

        await action({ request, params: {}, context: {} });

        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining('/points/5'),
            expect.objectContaining({
                method: 'DELETE'
            })
        );
    });

    it('gère intent="map-click" en ouvrant le modal POI', async () => {
        const formData = new URLSearchParams();
        formData.append('intent', 'map-click');
        formData.append('lat', '48.5734');
        formData.append('lon', '7.7521');

        const request = new Request('http://localhost:3000/map', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData
        });

        const response = await action({ request, params: {}, context: {} });

        expect(response?.status).toBe(302);
        const location = response?.headers.get('Location');
        expect(location).toContain('poiModal=true');
        expect(location).toContain('poiLat=48.5734');
        expect(location).toContain('poiLon=7.7521');
    });

    it('gère intent="poi-click" en ouvrant le modal équipement', async () => {
        const formData = new URLSearchParams();
        formData.append('intent', 'poi-click');
        formData.append('poiId', '5');

        const request = new Request('http://localhost:3000/map?mode=placement', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData
        });

        const response = await action({ request, params: {}, context: {} });

        expect(response?.status).toBe(302);
        const location = response?.headers.get('Location');
        expect(location).toContain('modal=equipment');
        expect(location).toContain('poiId=5');
        expect(location).toContain('eqType=');
        expect(location).toContain('eqQty=1');
    });
});
