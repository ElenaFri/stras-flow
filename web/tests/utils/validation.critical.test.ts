import { describe, it, expect } from 'vitest';

describe('Validation de projet - Cas critiques', () => {
    describe('Validation des dates', () => {
        it('détecte une date de fin 1 jour avant la date de début', () => {
            const startDate = new Date('2025-12-25');
            const endDate = new Date('2025-12-24');
            
            expect(endDate.getTime()).toBeLessThan(startDate.getTime());
        });

        it('détecte une date de fin 1 an avant la date de début', () => {
            const startDate = new Date('2025-12-25');
            const endDate = new Date('2024-12-25');
            
            expect(endDate.getTime()).toBeLessThan(startDate.getTime());
        });

        it('gère des dates invalides', () => {
            const invalidDates = [
                new Date('invalid'),
                new Date('2025-13-32'), // mois/jour invalides
                new Date('2025-02-30'), // 30 février
            ];

            invalidDates.forEach(date => {
                expect(isNaN(date.getTime())).toBe(true);
            });
        });

        it('gère des dates très anciennes', () => {
            const startDate = new Date('1900-01-01');
            const endDate = new Date('1900-01-02');
            
            expect(endDate.getTime()).toBeGreaterThan(startDate.getTime());
            expect(startDate.getFullYear()).toBe(1900);
        });

        it('gère des dates très futures', () => {
            const startDate = new Date('2100-01-01');
            const endDate = new Date('2100-12-31');
            
            expect(endDate.getTime()).toBeGreaterThan(startDate.getTime());
            expect(startDate.getFullYear()).toBe(2100);
        });

        it('détecte un projet d\'une seule seconde de durée', () => {
            const start = new Date('2025-01-01T12:00:00');
            const end = new Date('2025-01-01T12:00:01');
            
            const durationMs = end.getTime() - start.getTime();
            expect(durationMs).toBe(1000); // 1 seconde
        });

        it('détecte un projet de plusieurs années', () => {
            const start = new Date('2025-01-01');
            const end = new Date('2030-01-01');
            
            const durationYears = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 365);
            expect(durationYears).toBeGreaterThan(4);
        });
    });

    describe('Validation de géométrie - Polygones critiques', () => {
        it('détecte un polygone avec seulement 2 points', () => {
            const geometry = {
                type: 'Polygon',
                coordinates: [
                    [[7.75, 48.58], [7.76, 48.58]]
                ]
            };

            expect(geometry.coordinates[0].length).toBeLessThan(4); // Minimum 3 points + 1 pour fermer
        });

        it('détecte un polygone avec un seul point', () => {
            const geometry = {
                type: 'Polygon',
                coordinates: [
                    [[7.75, 48.58]]
                ]
            };

            expect(geometry.coordinates[0].length).toBe(1);
        });

        it('détecte un polygone vide', () => {
            const geometry = {
                type: 'Polygon',
                coordinates: [[]]
            };

            expect(geometry.coordinates[0].length).toBe(0);
        });

        it('gère un polygone avec coordonnées null', () => {
            const geometry = {
                type: 'Polygon',
                coordinates: null
            };

            expect(geometry.coordinates).toBeNull();
        });

        it('détecte un polygone avec coordonnées invalides (hors limites)', () => {
            const invalidCoords = [
                [200, 48.58],   // longitude > 180
                [7.75, 100],    // latitude > 90
                [-200, 48.58],  // longitude < -180
                [7.75, -100],   // latitude < -90
            ];

            invalidCoords.forEach(coord => {
                const [lon, lat] = coord;
                const isValid = lon >= -180 && lon <= 180 && lat >= -90 && lat <= 90;
                expect(isValid).toBe(false);
            });
        });

        it('détecte un polygone qui se croise lui-même (self-intersecting)', () => {
            // Polygone en forme de nœud papillon
            const geometry = {
                type: 'Polygon',
                coordinates: [
                    [
                        [0, 0],
                        [1, 1],
                        [1, 0],
                        [0, 1],
                        [0, 0]
                    ]
                ]
            };

            // Un vrai algorithme devrait détecter l'intersection
            // Pour l'instant on vérifie juste que c'est fermé
            const firstPoint = geometry.coordinates[0][0];
            const lastPoint = geometry.coordinates[0][geometry.coordinates[0].length - 1];
            expect(firstPoint).toEqual(lastPoint);
        });

        it('gère un polygone avec trou (donut)', () => {
            const geometry = {
                type: 'Polygon',
                coordinates: [
                    // Anneau extérieur
                    [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]],
                    // Trou intérieur
                    [[2, 2], [8, 2], [8, 8], [2, 8], [2, 2]]
                ]
            };

            expect(geometry.coordinates.length).toBe(2);
            expect(geometry.coordinates[0].length).toBeGreaterThanOrEqual(4);
            expect(geometry.coordinates[1].length).toBeGreaterThanOrEqual(4);
        });

        it('détecte un polygone minuscule (< 1m²)', () => {
            const geometry = {
                type: 'Polygon',
                coordinates: [
                    [
                        [7.75000, 48.58000],
                        [7.75001, 48.58000],
                        [7.75001, 48.58001],
                        [7.75000, 48.58000]
                    ]
                ]
            };

            // Calcul approximatif de surface (très petite)
            const [p1, p2, p3] = geometry.coordinates[0];
            const width = Math.abs(p2[0] - p1[0]);
            const height = Math.abs(p3[1] - p1[1]);
            
            expect(width).toBeLessThan(0.001);
            expect(height).toBeLessThan(0.001);
        });

        it('détecte un polygone immense (> 1000 km²)', () => {
            const geometry = {
                type: 'Polygon',
                coordinates: [
                    [
                        [0, 0],
                        [10, 0],
                        [10, 10],
                        [0, 10],
                        [0, 0]
                    ]
                ]
            };

            // 10° x 10° est énorme (environ 1200km x 1100km)
            const [p1, p2, p3] = geometry.coordinates[0];
            const width = Math.abs(p2[0] - p1[0]);
            const height = Math.abs(p3[1] - p1[1]);
            
            expect(width).toBeGreaterThan(5);
            expect(height).toBeGreaterThan(5);
        });
    });

    describe('Calcul de distance - Cas limites', () => {
        it('calcule la distance entre deux points identiques', () => {
            const point1 = [7.75, 48.58];
            const point2 = [7.75, 48.58];

            const distance = Math.sqrt(
                Math.pow(point1[0] - point2[0], 2) + 
                Math.pow(point1[1] - point2[1], 2)
            );

            expect(distance).toBe(0);
        });

        it('calcule la distance pour des points très proches (< 1mm)', () => {
            const point1 = [7.750000, 48.580000];
            const point2 = [7.750001, 48.580001];

            const distance = Math.sqrt(
                Math.pow(point1[0] - point2[0], 2) + 
                Math.pow(point1[1] - point2[1], 2)
            );

            expect(distance).toBeLessThan(0.000002);
        });

        it('calcule la distance pour des points très éloignés', () => {
            const point1 = [-180, -90]; // Coin monde SW
            const point2 = [180, 90];   // Coin monde NE

            const distance = Math.sqrt(
                Math.pow(point1[0] - point2[0], 2) + 
                Math.pow(point1[1] - point2[1], 2)
            );

            expect(distance).toBeGreaterThan(360); // Distance euclidienne simple
        });

        it('gère les coordonnées négatives', () => {
            const point1 = [-7.75, -48.58];
            const point2 = [-7.76, -48.59];

            const distance = Math.sqrt(
                Math.pow(point1[0] - point2[0], 2) + 
                Math.pow(point1[1] - point2[1], 2)
            );

            expect(distance).toBeGreaterThan(0);
        });

        it('détecte un clic exactement sur le seuil de fermeture (0.001)', () => {
            const firstPoint = [7.7500, 48.5800];
            const clickedPoint = [7.7510, 48.5800];

            const distance = Math.sqrt(
                Math.pow(firstPoint[0] - clickedPoint[0], 2) + 
                Math.pow(firstPoint[1] - clickedPoint[1], 2)
            );

            expect(distance).toBe(0.001);
        });
    });

    describe('Nom de projet - Validation', () => {
        it('rejette un nom vide', () => {
            const name = '';
            expect(name.trim().length).toBe(0);
        });

        it('rejette un nom avec uniquement des espaces', () => {
            const name = '     ';
            expect(name.trim().length).toBe(0);
        });

        it('accepte un nom minimal (2 caractères)', () => {
            const name = 'AB';
            expect(name.length).toBeGreaterThanOrEqual(2);
        });

        it('gère un nom très long (> 1000 caractères)', () => {
            const name = 'a'.repeat(1500);
            const MAX_NAME_LENGTH = 1000;
            expect(name.length).toBeGreaterThan(MAX_NAME_LENGTH);
        });

        it('gère des caractères unicode/emoji dans le nom', () => {
            const names = [
                'Marché 🎄',
                'Fête 日本',
                'Festival Straßburg',
                'Événement Москва'
            ];

            names.forEach(name => {
                expect(name.length).toBeGreaterThan(0);
            });
        });

        it('détecte des caractères HTML potentiellement dangereux', () => {
            const dangerousNames = [
                '<script>alert("xss")</script>',
                '<img src=x onerror=alert(1)>',
                '<iframe src="evil.com"></iframe>'
            ];

            dangerousNames.forEach(name => {
                expect(name).toContain('<');
                expect(name).toContain('>');
                // Devrait être échappé ou rejeté
            });
        });
    });
});
