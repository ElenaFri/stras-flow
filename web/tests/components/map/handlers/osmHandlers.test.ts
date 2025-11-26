import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createOSMHandlers } from '../../../../app/components/map/handlers/osmHandlers';

// Mock osmtogeojson
vi.mock('osmtogeojson', () => ({
    default: vi.fn(() => ({
        type: 'FeatureCollection',
        features: [
            {
                type: 'Feature',
                geometry: { type: 'Point', coordinates: [7.7521, 48.5734] },
                properties: { tags: { name: 'Test Place', amenity: 'square' } }
            }
        ]
    }))
}));

describe('osmHandlers', () => {
    let mockParams: any;

    beforeEach(() => {
        vi.clearAllMocks();
        
        mockParams = {
            osmFeaturesRef: { current: [] },
            localDatabase: { current: [] },
            leafletRef: {
                current: {
                    geoJSON: vi.fn().mockReturnValue({
                        addTo: vi.fn(),
                        eachLayer: vi.fn((callback) => {
                            // Simuler quelques couches
                            const mockLayer1 = {
                                feature: {
                                    geometry: { type: 'LineString' },
                                    properties: { tags: { highway: 'primary', name: 'Route 1' } }
                                },
                                setStyle: vi.fn()
                            };
                            const mockLayer2 = {
                                feature: {
                                    geometry: { type: 'Polygon' },
                                    properties: { tags: { building: 'yes' } }
                                },
                                setStyle: vi.fn()
                            };
                            callback(mockLayer1);
                            callback(mockLayer2);
                        })
                    })
                }
            },
            setLoadingProgress: vi.fn(),
            addTextAlongPath: vi.fn(),
            removeTextFromPath: vi.fn()
        };
    });

    describe('loadOSMData', () => {
        it('charge et parse les données OSM avec succès', async () => {
            const osmXML = `<?xml version="1.0"?>
                <osm version="0.6">
                    <node id="1" lat="48.5734" lon="7.7521">
                        <tag k="name" v="Place Kléber"/>
                        <tag k="amenity" v="square"/>
                    </node>
                </osm>`;

            global.fetch = vi.fn().mockResolvedValue({
                ok: true,
                text: async () => osmXML
            });

            const mockMap = { addLayer: vi.fn() };
            const handlers = createOSMHandlers(mockParams);
            
            await handlers.loadOSMData(mockMap);

            expect(global.fetch).toHaveBeenCalledWith('./map.osm');
            expect(mockParams.setLoadingProgress).toHaveBeenCalledWith(10);
            expect(mockParams.setLoadingProgress).toHaveBeenCalledWith(30);
            expect(mockParams.setLoadingProgress).toHaveBeenCalledWith(60);
            expect(mockParams.setLoadingProgress).toHaveBeenCalledWith(80);
            expect(mockParams.setLoadingProgress).toHaveBeenCalledWith(90);
            expect(mockParams.osmFeaturesRef.current.length).toBeGreaterThan(0);
        });

        it('gère les erreurs de chargement OSM', async () => {
            const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
            
            global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

            const mockMap = { addLayer: vi.fn() };
            const handlers = createOSMHandlers(mockParams);
            
            await handlers.loadOSMData(mockMap);

            expect(consoleErrorSpy).toHaveBeenCalledWith(
                'Erreur lors du chargement des données OSM:',
                expect.any(Error)
            );

            consoleErrorSpy.mockRestore();
        });

        it('construit la base de données de recherche locale', async () => {
            const osmXML = `<?xml version="1.0"?>
                <osm version="0.6">
                    <node id="1" lat="48.5734" lon="7.7521">
                        <tag k="name" v="Pharmacie"/>
                        <tag k="amenity" v="pharmacy"/>
                        <tag k="addr:housenumber" v="10"/>
                        <tag k="addr:street" v="Rue de la République"/>
                    </node>
                    <node id="2" lat="48.5800" lon="7.7600">
                        <tag k="name" v="Boulangerie"/>
                        <tag k="shop" v="bakery"/>
                    </node>
                </osm>`;

            global.fetch = vi.fn().mockResolvedValue({
                ok: true,
                text: async () => osmXML
            });

            const mockMap = { addLayer: vi.fn() };
            const handlers = createOSMHandlers(mockParams);
            
            await handlers.loadOSMData(mockMap);

            // Vérifier que la base de données locale a été construite
            expect(mockParams.localDatabase.current.length).toBeGreaterThan(0);
            
            // Vérifier qu'un élément avec nom existe
            const itemWithName = mockParams.localDatabase.current.find((item: any) => 
                item.name && item.name.length > 0
            );
            expect(itemWithName).toBeDefined();
        });

        it('traite différents types de géométrie', async () => {
            const osmXML = `<?xml version="1.0"?>
                <osm version="0.6">
                    <node id="1" lat="48.5734" lon="7.7521">
                        <tag k="name" v="Point"/>
                        <tag k="amenity" v="cafe"/>
                    </node>
                    <way id="2">
                        <nd ref="10"/>
                        <nd ref="11"/>
                        <tag k="name" v="Street"/>
                        <tag k="highway" v="primary"/>
                    </way>
                    <node id="10" lat="48.5800" lon="7.7600"/>
                    <node id="11" lat="48.5810" lon="7.7610"/>
                </osm>`;

            global.fetch = vi.fn().mockResolvedValue({
                ok: true,
                text: async () => osmXML
            });

            const mockMap = { addLayer: vi.fn() };
            const handlers = createOSMHandlers(mockParams);
            
            await handlers.loadOSMData(mockMap);

            expect(mockParams.osmFeaturesRef.current.length).toBeGreaterThan(0);
        });

        it('applique le style geoJSON à la carte', async () => {
            const osmXML = `<?xml version="1.0"?>
                <osm version="0.6">
                    <node id="1" lat="48.5734" lon="7.7521">
                        <tag k="name" v="Place"/>
                        <tag k="amenity" v="square"/>
                    </node>
                </osm>`;

            global.fetch = vi.fn().mockResolvedValue({
                ok: true,
                text: async () => osmXML
            });

            const mockMap = { addLayer: vi.fn() };
            const handlers = createOSMHandlers(mockParams);
            
            await handlers.loadOSMData(mockMap);

            expect(mockParams.leafletRef.current.geoJSON).toHaveBeenCalled();
        });
    });
});
