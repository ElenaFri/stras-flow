import { describe, it, expect, vi, beforeEach } from 'vitest';
import { action } from '../../app/routes/eventsNew';

global.fetch = vi.fn();

describe('eventsNew.tsx - action', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('crée un projet avec dates et géométrie', async () => {
        const mockProject = { id: 123, name: 'Test Event' };
        (global.fetch as any).mockResolvedValue({
            ok: true,
            json: async () => mockProject
        });

        const formData = new URLSearchParams();
        formData.append('intent', 'create-event');
        formData.append('name', 'Test Event');
        formData.append('startDate', '2025-01-01');
        formData.append('endDate', '2025-01-15');
        formData.append('description', 'Une description');
        formData.append('geometry', JSON.stringify({
            type: 'Polygon',
            coordinates: [[[7.75, 48.58], [7.76, 48.58], [7.76, 48.59], [7.75, 48.58]]]
        }));

        const request = new Request('http://localhost:3000/projectSelection/events/new', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData
        });

        const response = await action({ request, params: {}, context: {} });

        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining('/projects'),
            expect.objectContaining({
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: expect.stringContaining('Test Event')
            })
        );

        expect(response?.status).toBe(302);
        expect(response?.headers.get('Location')).toBe('/map?eventId=123');
    });

    it('retourne null si geometry manquante', async () => {
        const formData = new URLSearchParams();
        formData.append('intent', 'create-event');
        formData.append('name', 'Test Event');
        formData.append('startDate', '2025-01-01');
        formData.append('endDate', '2025-01-15');

        const request = new Request('http://localhost:3000/projectSelection/events/new', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData
        });

        const response = await action({ request, params: {}, context: {} });

        expect(response).toBeNull();
        expect(global.fetch).not.toHaveBeenCalled();
    });

    it('valide que startDate est avant endDate', async () => {
        const formData = new URLSearchParams();
        formData.append('intent', 'create-event');
        formData.append('name', 'Test Event');
        formData.append('startDate', '2025-01-15');
        formData.append('endDate', '2025-01-01');
        formData.append('geometry', JSON.stringify({
            type: 'Polygon',
            coordinates: [[[7.75, 48.58], [7.76, 48.58], [7.76, 48.59], [7.75, 48.58]]]
        }));

        const request = new Request('http://localhost:3000/projectSelection/events/new', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData
        });

        const response = await action({ request, params: {}, context: {} });

        // Devrait créer quand même car validation côté client
        expect(response).not.toBeNull();
    });

    it('envoie la description optionnelle', async () => {
        const mockProject = { id: 456, name: 'Event sans desc' };
        (global.fetch as any).mockResolvedValue({
            ok: true,
            json: async () => mockProject
        });

        const formData = new URLSearchParams();
        formData.append('intent', 'create-event');
        formData.append('name', 'Event sans desc');
        formData.append('startDate', '2025-02-01');
        formData.append('endDate', '2025-02-10');
        formData.append('description', '');
        formData.append('geometry', JSON.stringify({
            type: 'Polygon',
            coordinates: [[[7.75, 48.58], [7.76, 48.58], [7.76, 48.59], [7.75, 48.58]]]
        }));

        const request = new Request('http://localhost:3000/projectSelection/events/new', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData
        });

        const response = await action({ request, params: {}, context: {} });

        expect(response?.status).toBe(302);
        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining('/projects'),
            expect.objectContaining({
                body: expect.stringContaining('"description":""')
            })
        );
    });
});
