import { describe, it, expect, vi, beforeEach } from 'vitest';
import { action } from '../../app/routes/mapNewEvent';

global.fetch = vi.fn();

describe('mapNewEvent.tsx - action', () => {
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
        formData.append('geometry', JSON.stringify({
            type: 'Polygon',
            coordinates: [[[7.75, 48.58], [7.76, 48.58], [7.76, 48.59], [7.75, 48.58]]]
        }));

        const request = new Request('http://localhost:3000/map/events/new', {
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

        const request = new Request('http://localhost:3000/map/events/new', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData
        });

        const response = await action({ request, params: {}, context: {} });

        expect(response).toBeNull();
        expect(global.fetch).not.toHaveBeenCalled();
    });

    it('retourne null si l\'API échoue', async () => {
        (global.fetch as any).mockResolvedValue({
            ok: false,
            status: 500
        });

        const formData = new URLSearchParams();
        formData.append('intent', 'create-event');
        formData.append('name', 'Test Event');
        formData.append('geometry', JSON.stringify({ type: 'Polygon', coordinates: [] }));

        const request = new Request('http://localhost:3000/map/events/new', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData
        });

        const response = await action({ request, params: {}, context: {} });

        expect(response).toBeNull();
    });
});
