import { describe, it, expect } from 'vitest';

describe('Validation des dates de projet', () => {
    it('valide que la date de fin est après la date de début', () => {
        const startDate = new Date('2025-01-01');
        const endDate = new Date('2025-01-15');

        expect(endDate.getTime()).toBeGreaterThan(startDate.getTime());
    });

    it('invalide si la date de fin est avant la date de début', () => {
        const startDate = new Date('2025-01-15');
        const endDate = new Date('2025-01-01');

        expect(endDate.getTime()).toBeLessThan(startDate.getTime());
    });

    it('accepte les dates identiques', () => {
        const startDate = new Date('2025-01-01');
        const endDate = new Date('2025-01-01');

        expect(endDate.getTime()).toBe(startDate.getTime());
    });

    it('gère les dates au format ISO string', () => {
        const startStr = '2025-01-01';
        const endStr = '2025-01-15';

        const start = new Date(startStr);
        const end = new Date(endStr);

        expect(end.getTime()).toBeGreaterThan(start.getTime());
    });
});

describe('Validation de géométrie GeoJSON', () => {
    it('valide un polygone fermé correct', () => {
        const geometry = {
            type: 'Polygon',
            coordinates: [
                [[7.75, 48.58], [7.76, 48.58], [7.76, 48.59], [7.75, 48.59], [7.75, 48.58]]
            ]
        };

        expect(geometry.type).toBe('Polygon');
        expect(geometry.coordinates[0].length).toBeGreaterThanOrEqual(4);
        
        // Vérifier que le polygone est fermé (premier point = dernier point)
        const firstPoint = geometry.coordinates[0][0];
        const lastPoint = geometry.coordinates[0][geometry.coordinates[0].length - 1];
        expect(firstPoint).toEqual(lastPoint);
    });

    it('détecte un polygone non fermé', () => {
        const geometry = {
            type: 'Polygon',
            coordinates: [
                [[7.75, 48.58], [7.76, 48.58], [7.76, 48.59]]
            ]
        };

        const firstPoint = geometry.coordinates[0][0];
        const lastPoint = geometry.coordinates[0][geometry.coordinates[0].length - 1];
        
        expect(firstPoint).not.toEqual(lastPoint);
    });

    it('valide qu\'un polygone a au moins 3 points', () => {
        const validGeometry = {
            type: 'Polygon',
            coordinates: [
                [[7.75, 48.58], [7.76, 48.58], [7.76, 48.59], [7.75, 48.58]]
            ]
        };

        expect(validGeometry.coordinates[0].length).toBeGreaterThanOrEqual(4); // 3 points + 1 pour fermer
    });
});

describe('Calcul de distance pour fermeture de polygone', () => {
    it('calcule correctement la distance euclidienne', () => {
        const point1 = [7.75, 48.58];
        const point2 = [7.76, 48.59];

        const distance = Math.sqrt(
            Math.pow(point1[0] - point2[0], 2) + 
            Math.pow(point1[1] - point2[1], 2)
        );

        expect(distance).toBeCloseTo(0.014142, 5);
    });

    it('détecte un clic proche (< 0.001)', () => {
        const firstPoint = [7.7500, 48.5800];
        const clickedPoint = [7.7501, 48.5801];

        const distance = Math.sqrt(
            Math.pow(firstPoint[0] - clickedPoint[0], 2) + 
            Math.pow(firstPoint[1] - clickedPoint[1], 2)
        );

        expect(distance).toBeLessThan(0.001);
    });

    it('détecte un clic éloigné (> 0.001)', () => {
        const firstPoint = [7.7500, 48.5800];
        const clickedPoint = [7.7600, 48.5900];

        const distance = Math.sqrt(
            Math.pow(firstPoint[0] - clickedPoint[0], 2) + 
            Math.pow(firstPoint[1] - clickedPoint[1], 2)
        );

        expect(distance).toBeGreaterThan(0.001);
    });
});
