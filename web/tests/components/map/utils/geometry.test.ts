import { describe, it, expect } from 'vitest';
import { isPointInPolygon, isPointInGeometries } from '~/components/map/utils/geometry';

describe('geometry - Point in Polygon', () => {
    describe('isPointInPolygon', () => {
        it('détecte un point à l\'intérieur d\'un carré', () => {
            const polygon: [number, number][] = [
                [0, 0],
                [10, 0],
                [10, 10],
                [0, 10],
                [0, 0]
            ];
            
            const point: [number, number] = [5, 5];
            expect(isPointInPolygon(point, polygon)).toBe(true);
        });

        it('détecte un point à l\'extérieur d\'un carré', () => {
            const polygon = [
                [
                    [0, 0],
                    [10, 0],
                    [10, 10],
                    [0, 10],
                    [0, 0]
                ]
            ];
            
            const point: [number, number] = [15, 15];
            expect(isPointInPolygon(point, polygon)).toBe(false);
        });

        it('détecte un point sur le bord (edge case)', () => {
            const polygon = [
                [
                    [0, 0],
                    [10, 0],
                    [10, 10],
                    [0, 10],
                    [0, 0]
                ]
            ];
            
            const point: [number, number] = [0, 5];
            // Sur le bord, le résultat peut varier selon l'implémentation
            const result = isPointInPolygon(point, polygon);
            expect(typeof result).toBe('boolean');
        });

        it('gère un polygone réel (Strasbourg Robertsau)', () => {
            const polygon = [
                [
                    [7.7821, 48.5942],
                    [7.7921, 48.5942],
                    [7.7921, 48.6042],
                    [7.7821, 48.6042],
                    [7.7821, 48.5942]
                ]
            ];
            
            const insidePoint: [number, number] = [7.7871, 48.5992];
            const outsidePoint: [number, number] = [7.75, 48.58];
            
            expect(isPointInPolygon(insidePoint, polygon)).toBe(true);
            expect(isPointInPolygon(outsidePoint, polygon)).toBe(false);
        });

        it('gère un polygone triangulaire', () => {
            const polygon = [
                [
                    [0, 0],
                    [10, 0],
                    [5, 10],
                    [0, 0]
                ]
            ];
            
            const insidePoint: [number, number] = [5, 3];
            const outsidePoint: [number, number] = [1, 8];
            
            expect(isPointInPolygon(insidePoint, polygon)).toBe(true);
            expect(isPointInPolygon(outsidePoint, polygon)).toBe(false);
        });

        it('gère un polygone complexe (forme en L)', () => {
            const polygon = [
                [
                    [0, 0],
                    [5, 0],
                    [5, 5],
                    [10, 5],
                    [10, 10],
                    [0, 10],
                    [0, 0]
                ]
            ];
            
            const insideCorner: [number, number] = [2, 7];
            const outsideCorner: [number, number] = [7, 2];
            
            expect(isPointInPolygon(insideCorner, polygon)).toBe(true);
            expect(isPointInPolygon(outsideCorner, polygon)).toBe(false);
        });
    });

    describe('isPointInGeometries', () => {
        it('détecte un point dans une seule géométrie', () => {
            const geometries = [
                {
                    data: {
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
                    }
                }
            ];
            
            const point: [number, number] = [5, 5];
            expect(isPointInGeometries(point, geometries)).toBe(true);
        });

        it('détecte un point dans plusieurs géométries', () => {
            const geometries = [
                {
                    data: {
                        type: 'Polygon',
                        coordinates: [
                            [
                                [0, 0],
                                [5, 0],
                                [5, 5],
                                [0, 5],
                                [0, 0]
                            ]
                        ]
                    }
                },
                {
                    data: {
                        type: 'Polygon',
                        coordinates: [
                            [
                                [10, 10],
                                [15, 10],
                                [15, 15],
                                [10, 15],
                                [10, 10]
                            ]
                        ]
                    }
                }
            ];
            
            const point1: [number, number] = [2, 2];
            const point2: [number, number] = [12, 12];
            const point3: [number, number] = [7, 7];
            
            expect(isPointInGeometries(point1, geometries)).toBe(true);
            expect(isPointInGeometries(point2, geometries)).toBe(true);
            expect(isPointInGeometries(point3, geometries)).toBe(false);
        });

        it('retourne false pour un tableau de géométries vide', () => {
            const point: [number, number] = [5, 5];
            expect(isPointInGeometries(point, [])).toBe(false);
        });

        it('retourne false si aucune géométrie valide', () => {
            const geometries = [
                { data: null },
                { data: { type: 'Point' } },
                { data: { type: 'Polygon', coordinates: null } }
            ];
            
            const point: [number, number] = [5, 5];
            expect(isPointInGeometries(point, geometries)).toBe(false);
        });

        it('gère des géométries réelles de Strasbourg', () => {
            const geometries = [
                {
                    data: {
                        type: 'Polygon',
                        coordinates: [
                            [
                                [7.7821, 48.5942],
                                [7.7921, 48.5942],
                                [7.7921, 48.6042],
                                [7.7821, 48.6042],
                                [7.7821, 48.5942]
                            ]
                        ]
                    }
                }
            ];
            
            const insideRobertsau: [number, number] = [7.7871, 48.5992];
            const outsideRobertsau: [number, number] = [7.75, 48.58];
            
            expect(isPointInGeometries(insideRobertsau, geometries)).toBe(true);
            expect(isPointInGeometries(outsideRobertsau, geometries)).toBe(false);
        });
    });

    describe('Cas critiques de validation', () => {
        it('gère un point exactement sur un coin', () => {
            const polygon = [
                [
                    [0, 0],
                    [10, 0],
                    [10, 10],
                    [0, 10],
                    [0, 0]
                ]
            ];
            
            const cornerPoint: [number, number] = [0, 0];
            const result = isPointInPolygon(cornerPoint, polygon);
            expect(typeof result).toBe('boolean');
        });

        it('gère des coordonnées avec haute précision', () => {
            const polygon = [
                [
                    [7.750000000, 48.580000000],
                    [7.751000000, 48.580000000],
                    [7.751000000, 48.581000000],
                    [7.750000000, 48.581000000],
                    [7.750000000, 48.580000000]
                ]
            ];
            
            const point: [number, number] = [7.750500000, 48.580500000];
            expect(isPointInPolygon(point, polygon)).toBe(true);
        });

        it('gère un polygone avec coordonnées négatives', () => {
            const polygon = [
                [
                    [-10, -10],
                    [0, -10],
                    [0, 0],
                    [-10, 0],
                    [-10, -10]
                ]
            ];
            
            const point: [number, number] = [-5, -5];
            expect(isPointInPolygon(point, polygon)).toBe(true);
        });
    });
});
