import { describe, it, expect, vi, beforeEach } from 'vitest';
import { action } from '../../app/routes/map.poi.$poiId.equipment';

global.fetch = vi.fn();

describe('map.poi.$poiId.equipment.tsx - action', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('Suppression de POI', () => {
        it('supprime un POI via intent="delete-poi"', async () => {
            (global.fetch as any).mockResolvedValue({
                ok: true,
                status: 200
            });

            const formData = new URLSearchParams();
            formData.append('intent', 'delete-poi');

            const request = new Request('http://localhost:3000/map/poi/5/equipment?eventId=1', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData
            });

            const response = await action({ 
                request, 
                params: { poiId: '5' }, 
                context: {} 
            });

            expect(response?.status).toBe(302); // redirect
            expect(global.fetch).toHaveBeenCalledWith(
                expect.stringContaining('/points/5'),
                expect.objectContaining({ method: 'DELETE' })
            );
            
            const location = response?.headers.get('Location');
            expect(location).toContain('/map');
            expect(location).toContain('eventId=1');
        });

        it('gère la suppression d\'un POI déjà supprimé (404)', async () => {
            (global.fetch as any).mockResolvedValue({
                ok: false,
                status: 404
            });

            const formData = new URLSearchParams();
            formData.append('intent', 'delete-poi');

            const request = new Request('http://localhost:3000/map/poi/999/equipment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData
            });

            const response = await action({ 
                request, 
                params: { poiId: '999' }, 
                context: {} 
            });

            // 404 est toléré (POI déjà supprimé)
            expect(response?.status).toBe(302);
        });

        it('rejette un poiId invalide', async () => {
            const formData = new URLSearchParams();
            formData.append('intent', 'delete-poi');

            const request = new Request('http://localhost:3000/map/poi/invalid/equipment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData
            });

            await expect(
                action({ 
                    request, 
                    params: { poiId: 'invalid' }, 
                    context: {} 
                })
            ).rejects.toThrow('ID de POI invalide');
        });

        it('gère les erreurs serveur lors de la suppression', async () => {
            (global.fetch as any).mockResolvedValue({
                ok: false,
                status: 500
            });

            const formData = new URLSearchParams();
            formData.append('intent', 'delete-poi');

            const request = new Request('http://localhost:3000/map/poi/5/equipment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData
            });

            await expect(
                action({ 
                    request, 
                    params: { poiId: '5' }, 
                    context: {} 
                })
            ).rejects.toThrow('Erreur lors de la suppression du POI');
        });

        it('préserve les paramètres URL après suppression', async () => {
            (global.fetch as any).mockResolvedValue({
                ok: true,
                status: 200
            });

            const formData = new URLSearchParams();
            formData.append('intent', 'delete-poi');

            const request = new Request('http://localhost:3000/map/poi/5/equipment?eventId=10&search=test', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData
            });

            const response = await action({ 
                request, 
                params: { poiId: '5' }, 
                context: {} 
            });

            const location = response?.headers.get('Location');
            expect(location).toContain('eventId=10');
            expect(location).toContain('search=test');
        });
    });

    describe('Intent non reconnu', () => {
        it('redirige vers /map si intent inconnu', async () => {
            const formData = new URLSearchParams();
            formData.append('intent', 'unknown-action');

            const request = new Request('http://localhost:3000/map/poi/5/equipment?eventId=1', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData
            });

            const response = await action({ 
                request, 
                params: { poiId: '5' }, 
                context: {} 
            });

            expect(response?.status).toBe(302);
            const location = response?.headers.get('Location');
            expect(location).toContain('/map');
        });

        it('redirige vers /map sans intent', async () => {
            const formData = new URLSearchParams();
            // Pas d'intent

            const request = new Request('http://localhost:3000/map/poi/5/equipment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData
            });

            const response = await action({ 
                request, 
                params: { poiId: '5' }, 
                context: {} 
            });

            expect(response?.status).toBe(302);
        });
    });
});
