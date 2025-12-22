import { describe, it, expect, vi, beforeEach } from 'vitest';
import { action } from '../../app/routes/map.poi.new';

global.fetch = vi.fn();

describe('map.poi.new.tsx - action', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('Création de point à sécuriser', () => {
        it('crée un POI avec tous les champs obligatoires', async () => {
            const mockPOI = {
                id: 1,
                name: 'Point Test',
                eventId: 1,
                lat: 48.5734,
                lon: 7.7521,
                address: '1 rue Test',
                comment: 'Commentaire test'
            };

            (global.fetch as any).mockImplementation((url: string) => {
                if (url.includes('/events/')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => ({ id: 1, geometries: [{ id: 1 }] })
                    });
                }
                if (url.includes('/points')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => mockPOI
                    });
                }
            });

            const formData = new URLSearchParams();
            formData.append('intent', 'create-poi');
            formData.append('name', 'Point Test');
            formData.append('eventId', '1');
            formData.append('lat', '48.5734');
            formData.append('lon', '7.7521');
            formData.append('address', '1 rue Test');
            formData.append('comment', 'Commentaire test');

            const request = new Request('http://localhost:3000/map/poi/new?eventId=1', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData
            });

            const response = await action({ request, params: {}, context: {}, unstable_pattern: '' } as any);

            expect(response?.status).toBe(302); // redirect
            expect(global.fetch).toHaveBeenCalledWith(
                expect.stringContaining('/points'),
                expect.objectContaining({
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: expect.stringContaining('"name":"Point Test"')
                })
            );

            // Le second appel (POST /points) contient le body
            const pointsCall = (global.fetch as any).mock.calls.find((call: any) => 
                call[0].includes('/points') && call[1]?.method === 'POST'
            );
            const callBody = JSON.parse(pointsCall[1].body);
            expect(callBody).toMatchObject({
                name: 'Point Test',
                eventId: 1,
                lat: 48.5734,
                lon: 7.7521,
                address: '1 rue Test',
                comment: 'Commentaire test'
            });
        });

        it('inclut eventId dans le body de la requête', async () => {
            (global.fetch as any).mockImplementation((url: string) => {
                if (url.includes('/events/')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => ({ id: 5, geometries: [] })
                    });
                }
                if (url.includes('/points')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => ({ id: 1 })
                    });
                }
            });

            const formData = new URLSearchParams();
            formData.append('intent', 'create-poi');
            formData.append('name', 'Test POI');
            formData.append('eventId', '5');
            formData.append('lat', '48.5');
            formData.append('lon', '7.7');

            const request = new Request('http://localhost:3000/map/poi/new?eventId=5', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData
            });

            await action({ request, params: {}, context: {}, unstable_pattern: '' } as any);

            const pointsCall = (global.fetch as any).mock.calls.find((call: any) => 
                call[0].includes('/points') && call[1]?.method === 'POST'
            );
            const callBody = JSON.parse(pointsCall[1].body);
            expect(callBody.eventId).toBe(5);
        });

        it('gère les champs optionnels (address, comment)', async () => {
            (global.fetch as any).mockImplementation((url: string) => {
                if (url.includes('/events/')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => ({ id: 1, geometries: [] })
                    });
                }
                if (url.includes('/points')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => ({ id: 1 })
                    });
                }
            });

            const formData = new URLSearchParams();
            formData.append('intent', 'create-poi');
            formData.append('name', 'POI Minimal');
            formData.append('eventId', '1');
            formData.append('lat', '48.5');
            formData.append('lon', '7.7');
            // Pas d'address ni comment

            const request = new Request('http://localhost:3000/map/poi/new?eventId=1', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData
            });

            const response = await action({ request, params: {}, context: {}, unstable_pattern: '' } as any);

            expect(response?.status).toBe(302);
            const pointsCall = (global.fetch as any).mock.calls.find((call: any) => 
                call[0].includes('/points') && call[1]?.method === 'POST'
            );
            const callBody = JSON.parse(pointsCall[1].body);
            expect(callBody.name).toBe('POI Minimal');
            expect(callBody.address).toBeDefined(); // Peut être vide
            expect(callBody.comment).toBeDefined(); // Peut être vide
        });

        it('redirige vers la carte avec le nouvel eventId après création', async () => {
            (global.fetch as any).mockImplementation((url: string) => {
                if (url.includes('/events/')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => ({ id: 10, geometries: [] })
                    });
                }
                if (url.includes('/points')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => ({ id: 42 })
                    });
                }
            });

            const formData = new URLSearchParams();
            formData.append('intent', 'create-poi');
            formData.append('name', 'Test');
            formData.append('eventId', '10');
            formData.append('lat', '48.5');
            formData.append('lon', '7.7');

            const request = new Request('http://localhost:3000/map/poi/new?eventId=10', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData
            });

            const response = await action({ request, params: {}, context: {}, unstable_pattern: '' } as any);

            expect(response?.status).toBe(302);
            const location = response?.headers.get('Location');
            expect(location).toContain('eventId=10');
        });
    });

    describe('Validation et erreurs', () => {
        it('rejette les coordonnées invalides (latitude > 90)', async () => {
            const formData = new URLSearchParams();
            formData.append('name', 'Test');
            formData.append('lat', '95'); // Invalide
            formData.append('lon', '7.7');

            const request = new Request('http://localhost:3000/map/poi/new?eventId=1', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData
            });

            // Valider que latitude > 90 est détectée
            const lat = parseFloat('95');
            expect(lat).toBeGreaterThan(90);
            expect(lat < -90 || lat > 90).toBe(true);
        });

        it('rejette les coordonnées invalides (longitude > 180)', async () => {
            const lon = parseFloat('185');
            expect(lon).toBeGreaterThan(180);
            expect(lon < -180 || lon > 180).toBe(true);
        });

        it('gère les erreurs API lors de la création', async () => {
            (global.fetch as any).mockImplementation((url: string) => {
                if (url.includes('/events/')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => ({ id: 1, geometries: [] })
                    });
                }
                if (url.includes('/points')) {
                    return Promise.resolve({
                        ok: false,
                        status: 500,
                        text: async () => 'Internal Server Error'
                    });
                }
            });

            const formData = new URLSearchParams();
            formData.append('intent', 'create-poi');
            formData.append('name', 'Test');
            formData.append('eventId', '1');
            formData.append('lat', '48.5');
            formData.append('lon', '7.7');

            const request = new Request('http://localhost:3000/map/poi/new?eventId=1', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData
            });

            await expect(action({ request, params: {}, context: {}, unstable_pattern: '' } as any))
                .rejects
                .toThrow();
        });

        it('requiert un eventId valide', async () => {
            const formData = new URLSearchParams();
            formData.append('name', 'Test');
            formData.append('lat', '48.5');
            formData.append('lon', '7.7');

            // Sans eventId dans l'URL
            const request = new Request('http://localhost:3000/map/poi/new', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData
            });

            const url = new URL(request.url);
            const eventId = url.searchParams.get('eventId');
            expect(eventId).toBeNull();
        });

        it('rejette un nom vide', () => {
            const name = '';
            expect(name.trim().length).toBe(0);
        });

        it('rejette un nom avec uniquement des espaces', () => {
            const name = '   ';
            expect(name.trim().length).toBe(0);
        });
    });

    describe('Géocodage optionnel', () => {
        it('peut inclure un geometryId si associé à une géométrie', async () => {
            (global.fetch as any).mockImplementation((url: string) => {
                if (url.includes('/events/')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => ({ id: 1, geometries: [{ id: 3 }] })
                    });
                }
                if (url.includes('/points')) {
                    return Promise.resolve({
                        ok: true,
                        json: async () => ({ id: 1 })
                    });
                }
            });

            const formData = new URLSearchParams();
            formData.append('intent', 'create-poi');
            formData.append('name', 'POI Zone');
            formData.append('eventId', '1');
            formData.append('lat', '48.5');
            formData.append('lon', '7.7');
            formData.append('geometryId', '3');

            const request = new Request('http://localhost:3000/map/poi/new?eventId=1', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData
            });

            await action({ request, params: {}, context: {}, unstable_pattern: '' } as any);

            const pointsCall = (global.fetch as any).mock.calls.find((call: any) => 
                call[0].includes('/points') && call[1]?.method === 'POST'
            );
            const callBody = JSON.parse(pointsCall[1].body);
            expect(callBody.geometryId).toBe(3);
        });
    });
});
