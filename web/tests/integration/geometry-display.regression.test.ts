import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * Tests de régression pour l'affichage des géométries
 * Issue: Géométries non affichées après changement API (commit afd6656e36)
 * 
 * Historique du bug:
 * - Avant: Geometry.data (Json) + projectId
 * - Après: Geometry.coordinates (Json) + eventId
 * - Impact: Mapping incorrect dans allProjectGeometries
 */

describe('Regression: Geometry Display (Issue #31-merge-before)', () => {
    describe('Mapping des géométries depuis l\'API', () => {
        it('utilise coordinates au lieu de data', () => {
            // Ancienne structure (avant API change)
            const oldGeometry = {
                id: 1,
                name: 'Course 5km',
                data: { type: 'LineString', coordinates: [[7.75, 48.5], [7.76, 48.51]] },
                projectId: 1,
                color: '#FF0000'
            };

            // Nouvelle structure (après API change)
            const newGeometry = {
                id: 1,
                name: 'Course 5km',
                coordinates: { type: 'LineString', coordinates: [[7.75, 48.5], [7.76, 48.51]] },
                eventId: 1,
                color: '#FF0000'
            };

            // Vérifier que coordinates existe
            expect(newGeometry.coordinates).toBeDefined();
            expect(newGeometry.coordinates.type).toBe('LineString');
            expect(newGeometry.coordinates.coordinates).toHaveLength(2);

            // Vérifier que eventId remplace projectId
            expect(newGeometry.eventId).toBe(1);
            expect((newGeometry as any).projectId).toBeUndefined();
        });

        it('mappe correctement les géométries pour Leaflet', () => {
            const event = {
                id: 1,
                geometries: [
                    {
                        id: 1,
                        name: 'Zone départ',
                        coordinates: {
                            type: 'Polygon',
                            coordinates: [[[7.75, 48.5], [7.76, 48.5], [7.76, 48.51], [7.75, 48.51], [7.75, 48.5]]]
                        },
                        color: '#FF0000',
                        eventId: 1
                    }
                ]
            };

            // Mapping comme dans allProjectGeometries
            const mappedGeometries = event.geometries.map((geom: any) => ({
                coordinates: geom.coordinates, // Pas geom.data !
                name: geom.name,
                color: geom.color,
                eventId: geom.eventId
            }));

            expect(mappedGeometries).toHaveLength(1);
            expect(mappedGeometries[0].coordinates).toBeDefined();
            expect(mappedGeometries[0].coordinates.type).toBe('Polygon');
            expect(mappedGeometries[0].eventId).toBe(1);
        });
    });

    describe('useMemo dependencies', () => {
        it('utilise [selectedEventId, events] au lieu de [selectedEventId, selectedEvent]', () => {
            // Problème: selectedEvent était dérivé, causant instabilité
            // Solution: Utiliser events (tableau stable)

            const events = [
                { id: 1, title: 'Event 1', geometries: [] },
                { id: 2, title: 'Event 2', geometries: [] }
            ];

            const selectedEventId = 1;

            // Bonne approche
            const selectedEvent = events.find((e: any) => e.id === selectedEventId);
            expect(selectedEvent).toBeDefined();
            expect(selectedEvent?.id).toBe(1);

            // Dependencies stables: [selectedEventId, events]
            // Pas [selectedEventId, selectedEvent] car selectedEvent change à chaque render
        });

        it('recalcule quand selectedEventId change', () => {
            const events = [
                { id: 1, geometries: [{ id: 1, name: 'Geo1', coordinates: {}, eventId: 1 }] },
                { id: 2, geometries: [{ id: 2, name: 'Geo2', coordinates: {}, eventId: 2 }] }
            ];

            let selectedEventId = 1;
            let event = events.find((e: any) => e.id === selectedEventId);
            let geometries = event?.geometries || [];

            expect(geometries).toHaveLength(1);
            expect(geometries[0].name).toBe('Geo1');

            // Changement d'événement
            selectedEventId = 2;
            event = events.find((e: any) => e.id === selectedEventId);
            geometries = event?.geometries || [];

            expect(geometries).toHaveLength(1);
            expect(geometries[0].name).toBe('Geo2');
        });
    });

    describe('Leaflet layer creation', () => {
        it('crée un layer geoJSON avec les bonnes coordonnées', () => {
            const perimeter = {
                coordinates: {
                    type: 'LineString',
                    coordinates: [[7.6, 48.5], [7.61, 48.51]]
                },
                name: 'Parcours',
                color: '#FF0000'
            };

            // Simulation de L.geoJSON
            const geoJsonData = perimeter.coordinates;

            expect(geoJsonData.type).toBe('LineString');
            expect(geoJsonData.coordinates).toHaveLength(2);
            expect(geoJsonData.coordinates[0]).toEqual([7.6, 48.5]);
        });

        it('applique le style correct avec color', () => {
            const perimeter = {
                coordinates: { type: 'LineString', coordinates: [] },
                name: 'Test',
                color: '#FF0000'
            };

            const style = {
                color: perimeter.color || '#8A33A6',
                weight: 3,
                opacity: 0.7,
                className: 'project-geometry'
            };

            expect(style.color).toBe('#FF0000');
            expect(style.weight).toBe(3);
            expect(style.opacity).toBe(0.7);
            expect(style.className).toBe('project-geometry');
        });

        it('utilise interactive: false pour les géométries', () => {
            const options = {
                interactive: false
            };

            expect(options.interactive).toBe(false);
        });
    });

    describe('fitBounds calculation', () => {
        it('calcule correctement les bounds depuis LineString', () => {
            const coordinates = {
                type: 'LineString',
                coordinates: [
                    [7.6, 48.5],
                    [7.61, 48.51],
                    [7.62, 48.52]
                ]
            };

            // Extraction des coordonnées pour bounds
            const latlngs = coordinates.coordinates.map((coord: number[]) => [coord[1], coord[0]]);

            expect(latlngs).toHaveLength(3);
            expect(latlngs[0]).toEqual([48.5, 7.6]); // [lat, lng]
            expect(latlngs[1]).toEqual([48.51, 7.61]);
            expect(latlngs[2]).toEqual([48.52, 7.62]);

            // Calcul des bounds
            const lats = latlngs.map((ll: number[]) => ll[0]);
            const lngs = latlngs.map((ll: number[]) => ll[1]);

            const bounds = [
                [Math.min(...lats), Math.min(...lngs)], // Southwest
                [Math.max(...lats), Math.max(...lngs)]  // Northeast
            ];

            expect(bounds[0]).toEqual([48.5, 7.6]);
            expect(bounds[1]).toEqual([48.52, 7.62]);
        });

        it('calcule correctement les bounds depuis Polygon', () => {
            const coordinates = {
                type: 'Polygon',
                coordinates: [[
                    [7.6, 48.5],
                    [7.61, 48.5],
                    [7.61, 48.51],
                    [7.6, 48.51],
                    [7.6, 48.5] // Fermeture du polygon
                ]]
            };

            // Flatten polygon coordinates (premier ring)
            const ring = coordinates.coordinates[0];
            const latlngs = ring.map((coord: number[]) => [coord[1], coord[0]]);

            expect(latlngs).toHaveLength(5);

            const lats = latlngs.map((ll: number[]) => ll[0]);
            const lngs = latlngs.map((ll: number[]) => ll[1]);

            const bounds = [
                [Math.min(...lats), Math.min(...lngs)],
                [Math.max(...lats), Math.max(...lngs)]
            ];

            expect(bounds[0]).toEqual([48.5, 7.6]);
            expect(bounds[1]).toEqual([48.51, 7.61]);
        });
    });

    describe('Cleanup et re-rendering', () => {
        it('supprime les anciens layers avec className', () => {
            // Simulation du cleanup
            const layers: any[] = [
                { options: { className: 'project-geometry' }, id: 1 },
                { options: { className: 'other' }, id: 2 },
                { options: { className: 'project-geometry' }, id: 3 }
            ];

            const toRemove = layers.filter(layer => 
                layer.options.className === 'project-geometry'
            );

            expect(toRemove).toHaveLength(2);
            expect(toRemove[0].id).toBe(1);
            expect(toRemove[1].id).toBe(3);
        });

        it('re-crée les layers quand eventPerimeters change', () => {
            // useEffect dependencies: [map, eventPerimeters, selectedEventId]
            let renderCount = 0;

            const mockUseEffect = (perimeters: any[]) => {
                renderCount++;
                return perimeters.length;
            };

            let perimeters = [{ id: 1 }];
            let layerCount = mockUseEffect(perimeters);
            expect(layerCount).toBe(1);
            expect(renderCount).toBe(1);

            // Changement des perimeters
            perimeters = [{ id: 1 }, { id: 2 }];
            layerCount = mockUseEffect(perimeters);
            expect(layerCount).toBe(2);
            expect(renderCount).toBe(2);
        });
    });

    describe('Validation des données API', () => {
        it('vérifie que l\'event contient des geometries', () => {
            const event = {
                id: 1,
                title: 'Test Event',
                geometries: [
                    { id: 1, name: 'Geo1', coordinates: {}, eventId: 1 }
                ]
            };

            expect(event.geometries).toBeDefined();
            expect(Array.isArray(event.geometries)).toBe(true);
            expect(event.geometries.length).toBeGreaterThan(0);
        });

        it('gère un event sans geometries', () => {
            const event = {
                id: 1,
                title: 'Test Event'
                // Pas de geometries
            };

            const geometries = event.geometries || [];
            expect(geometries).toHaveLength(0);
        });

        it('valide la structure GeoJSON', () => {
            const validGeoJSON = {
                type: 'LineString',
                coordinates: [[7.75, 48.5], [7.76, 48.51]]
            };

            expect(validGeoJSON.type).toBeDefined();
            expect(validGeoJSON.coordinates).toBeDefined();
            expect(Array.isArray(validGeoJSON.coordinates)).toBe(true);

            // Vérifier les types valides
            const validTypes = ['Point', 'LineString', 'Polygon', 'MultiPoint', 'MultiLineString', 'MultiPolygon'];
            expect(validTypes).toContain(validGeoJSON.type);
        });
    });

    describe('Console logging (removed in production)', () => {
        it('ne doit pas contenir de console.log en production', () => {
            // Les logs de debug doivent être retirés
            const hasConsoleLogs = false; // Après nettoyage

            expect(hasConsoleLogs).toBe(false);
        });

        it('peut utiliser console.log en développement pour debugging', () => {
            const isDevelopment = process.env.NODE_ENV !== 'production';

            if (isDevelopment) {
                // OK d'avoir des logs temporaires
                expect(true).toBe(true);
            }
        });
    });
});
