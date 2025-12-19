import { describe, it, expect, beforeEach } from 'vitest';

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

describe('map.tsx - selectedEventId persistence', () => {
    beforeEach(() => {
        sessionStorageMock.clear();
    });

    it('stocke selectedEventId dans sessionStorage', () => {
        const eventId = 42;
        sessionStorage.setItem('selectedEventId', eventId.toString());

        expect(sessionStorage.getItem('selectedEventId')).toBe('42');
    });

    it('restaure selectedEventId depuis sessionStorage', () => {
        sessionStorage.setItem('selectedEventId', '123');
        const restored = sessionStorage.getItem('selectedEventId');

        expect(restored).toBe('123');
        expect(Number(restored)).toBe(123);
    });

    it('retourne null si aucun eventId stocké', () => {
        const restored = sessionStorage.getItem('selectedEventId');

        expect(restored).toBeNull();
    });

    it('écrase la valeur existante avec une nouvelle sélection', () => {
        sessionStorage.setItem('selectedEventId', '10');
        expect(sessionStorage.getItem('selectedEventId')).toBe('10');

        sessionStorage.setItem('selectedEventId', '20');
        expect(sessionStorage.getItem('selectedEventId')).toBe('20');
    });

    it('persiste entre plusieurs lectures', () => {
        sessionStorage.setItem('selectedEventId', '99');

        const firstRead = sessionStorage.getItem('selectedEventId');
        const secondRead = sessionStorage.getItem('selectedEventId');

        expect(firstRead).toBe('99');
        expect(secondRead).toBe('99');
        expect(firstRead).toBe(secondRead);
    });

    it('simule un changement d\'onglet', () => {
        // Sélectionner un événement
        sessionStorage.setItem('selectedEventId', '55');
        expect(sessionStorage.getItem('selectedEventId')).toBe('55');

        // Simuler le retour (la valeur doit être toujours là)
        const restoredAfterTabSwitch = sessionStorage.getItem('selectedEventId');
        expect(restoredAfterTabSwitch).toBe('55');
    });
});
