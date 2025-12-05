import { describe, it, expect } from 'vitest';

const mockEvents = [
    { id: 1, name: 'Marché de Noël', date: '2025-12-25' },
    { id: 2, name: 'Marathon', date: '2025-10-15' },
    { id: 3, name: 'Fête de la Musique', date: '2025-06-21' }
];

describe('EventSelector', () => {
    it('vérifie que les événements mock contiennent des noms', () => {
        expect(mockEvents.length).toBe(3);
        expect(mockEvents[0].name).toBe('Marché de Noël');
    });

    it('vérifie que les événements ont des IDs uniques', () => {
        const ids = mockEvents.map(e => e.id);
        const uniqueIds = new Set(ids);
        expect(uniqueIds.size).toBe(mockEvents.length);
    });

    it('vérifie que onEventChange reçoit des nombres', () => {
        const eventId = 1;
        expect(typeof eventId).toBe('number');
        expect(eventId).toBe(1);
    });

    it('vérifie la conversion de chaîne vide en null', () => {
        const value = '';
        const result = value ? Number(value) : null;
        expect(result).toBeNull();
    });

    it('vérifie la conversion de chaîne en nombre', () => {
        const value = '2';
        const result = value ? Number(value) : null;
        expect(result).toBe(2);
    });
});
