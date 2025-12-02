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

    // Test supprimé : create-poi est maintenant géré par mapPoiNew.tsx

    it('gère intent="create-equipment" en créant un équipement via API', async () => {
        // Mock du fetch pour récupérer le POI
        (global.fetch as any).mockResolvedValueOnce({
            ok: true,
            json: async () => ({ id: 5, lat: 48.5734, lon: 7.7521, name: 'Test POI' })
        });
        // Mock du fetch pour créer l'équipement
        (global.fetch as any).mockResolvedValueOnce({
            ok: true,
            json: async () => ({ id: 1 })
        });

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

        // Vérifier que le POI a été récupéré
        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining('/points/5'),
        );
        // Vérifier que l'équipement a été créé
        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining('/equipments'),
            expect.objectContaining({
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            })
        );
    });

    // Test supprimé : delete-poi est maintenant géré par mapPoiEquipment.tsx

    it('gère intent="map-click" en redirigeant vers /map/poi/new', async () => {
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
        expect(location).toContain('/map/poi/new');
        expect(location).toContain('lat=48.5734');
        expect(location).toContain('lon=7.7521');
    });

    it('gère intent="poi-click" en redirigeant vers /map/poi/:poiId/equipment', async () => {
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
        expect(location).toContain('/map/poi/5/equipment');
        expect(location).toContain('mode=placement');
    });
});
