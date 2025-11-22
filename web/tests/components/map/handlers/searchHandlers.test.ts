import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createSearchHandlers } from '../../../../app/components/map/handlers/searchHandlers';

describe('searchHandlers', () => {
    let mockParams: any;
    let mockMapInstance: any;

    beforeEach(() => {
        vi.clearAllMocks();

        mockMapInstance = {
            removeLayer: vi.fn(),
            setView: vi.fn(),
            flyTo: vi.fn()
        };

        mockParams = {
            searchTerm: '',
            mapInstance: mockMapInstance,
            leafletRef: {
                current: {
                    Icon: vi.fn(() => ({})),
                    marker: vi.fn().mockImplementation(() => {
                        const mockMarker = {
                            addTo: vi.fn().mockReturnThis(),
                            bindPopup: vi.fn().mockReturnThis(),
                            openPopup: vi.fn().mockReturnThis(),
                            on: vi.fn().mockReturnThis()
                        };
                        mockParams.searchMarkersRef.current.push(mockMarker);
                        return mockMarker;
                    })
                }
            },
            localDatabase: { current: [] },
            osmFeaturesRef: { current: [] },
            searchMarkersRef: { current: [] },
            setPOIModal: vi.fn()
        };
    });

    describe('handleSearch', () => {
        it('ne fait rien si le terme de recherche est vide', async () => {
            mockParams.searchTerm = '   ';
            const handlers = createSearchHandlers(mockParams);
            
            const mockEvent = { preventDefault: vi.fn() };
            await handlers.handleSearch(mockEvent as any);

            expect(mockEvent.preventDefault).toHaveBeenCalled();
            expect(mockParams.leafletRef.current.marker).not.toHaveBeenCalled();
        });

        it('ne fait rien si la carte n\'est pas initialisée', async () => {
            mockParams.searchTerm = 'pharmacie';
            mockParams.mapInstance = null;
            const handlers = createSearchHandlers(mockParams);
            
            const mockEvent = { preventDefault: vi.fn() };
            await handlers.handleSearch(mockEvent as any);

            expect(mockParams.leafletRef.current.marker).not.toHaveBeenCalled();
        });

        it('recherche et affiche les résultats avec succès', async () => {
            mockParams.searchTerm = 'pharmacie';
            mockParams.localDatabase.current = [
                {
                    name: 'Pharmacie Centrale',
                    lat: 48.5839,
                    lon: 7.7455,
                    type: 'amenity',
                    address: '10 Rue de la République'
                },
                {
                    name: 'Pharmacie du Centre',
                    lat: 48.5850,
                    lon: 7.7460,
                    type: 'amenity',
                    address: '15 Place Kléber'
                },
                {
                    name: 'Boulangerie',
                    lat: 48.5860,
                    lon: 7.7470,
                    type: 'shop'
                }
            ];

            const handlers = createSearchHandlers(mockParams);
            
            const mockEvent = { preventDefault: vi.fn() };
            await handlers.handleSearch(mockEvent as any);

            // Devrait créer des marqueurs pour les pharmacies trouvées
            expect(mockParams.leafletRef.current.marker).toHaveBeenCalled();
            expect(mockParams.searchMarkersRef.current.length).toBeGreaterThan(0);
        });

        it('supprime les marqueurs de recherche précédents', async () => {
            const oldMarker1 = { remove: vi.fn() };
            const oldMarker2 = { remove: vi.fn() };
            mockParams.searchMarkersRef.current = [oldMarker1, oldMarker2];
            mockParams.searchTerm = 'cafe';
            mockParams.localDatabase.current = [
                {
                    name: 'Café Central',
                    lat: 48.5839,
                    lon: 7.7455,
                    type: 'amenity'
                }
            ];

            const handlers = createSearchHandlers(mockParams);
            
            const mockEvent = { preventDefault: vi.fn() };
            await handlers.handleSearch(mockEvent as any);

            expect(mockMapInstance.removeLayer).toHaveBeenCalledWith(oldMarker1);
            expect(mockMapInstance.removeLayer).toHaveBeenCalledWith(oldMarker2);
        });

        it('crée des popups avec les bonnes informations', async () => {
            mockParams.searchTerm = 'kléber';
            mockParams.localDatabase.current = [
                {
                    name: 'Place Kléber',
                    lat: 48.5839,
                    lon: 7.7455,
                    type: 'place',
                    address: 'Place Kléber, Strasbourg'
                }
            ];

            const mockMarker = {
                addTo: vi.fn().mockReturnThis(),
                bindPopup: vi.fn().mockReturnThis(),
                openPopup: vi.fn().mockReturnThis()
            };

            mockParams.leafletRef.current.marker = vi.fn(() => mockMarker);

            const handlers = createSearchHandlers(mockParams);
            
            const mockEvent = { preventDefault: vi.fn() };
            await handlers.handleSearch(mockEvent as any);

            expect(mockMarker.bindPopup).toHaveBeenCalled();
            const popupContent = mockMarker.bindPopup.mock.calls[0][0];
            expect(popupContent).toContain('Place Kléber');
        });

        it('gère la recherche multi-mots', async () => {
            mockParams.searchTerm = 'rue république';
            mockParams.localDatabase.current = [
                {
                    name: 'Rue de la République',
                    lat: 48.5839,
                    lon: 7.7455,
                    type: 'highway'
                },
                {
                    name: 'Rue du Commerce',
                    lat: 48.5850,
                    lon: 7.7460,
                    type: 'highway'
                }
            ];

            const handlers = createSearchHandlers(mockParams);
            
            const mockEvent = { preventDefault: vi.fn() };
            await handlers.handleSearch(mockEvent as any);

            // Devrait trouver "Rue de la République" seulement
            expect(mockParams.leafletRef.current.marker).toHaveBeenCalled();
        });

        it('trie les résultats par score de pertinence', async () => {
            mockParams.searchTerm = 'pharmacie';
            mockParams.localDatabase.current = [
                {
                    name: 'Pharmacie',
                    lat: 48.5839,
                    lon: 7.7455,
                    type: 'amenity'
                },
                {
                    name: 'Pharmacie Centrale',
                    lat: 48.5850,
                    lon: 7.7460,
                    type: 'amenity'
                },
                {
                    name: 'Grande Pharmacie de Strasbourg',
                    lat: 48.5860,
                    lon: 7.7470,
                    type: 'amenity'
                }
            ];

            const markers: any[] = [];
            mockParams.leafletRef.current.marker = vi.fn((coords) => {
                const marker = {
                    coords,
                    addTo: vi.fn().mockReturnThis(),
                    bindPopup: vi.fn().mockReturnThis(),
                    openPopup: vi.fn().mockReturnThis()
                };
                markers.push(marker);
                return marker;
            });

            const handlers = createSearchHandlers(mockParams);
            
            const mockEvent = { preventDefault: vi.fn() };
            await handlers.handleSearch(mockEvent as any);

            expect(markers.length).toBeGreaterThan(0);
            // Le premier résultat devrait être "Pharmacie" (match exact)
            expect(markers[0].coords[0]).toBe(48.5839);
        });

        it('gère les erreurs de recherche', async () => {
            const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
            
            mockParams.searchTerm = 'test';
            mockParams.localDatabase.current = null as any; // Force une erreur

            const handlers = createSearchHandlers(mockParams);
            
            const mockEvent = { preventDefault: vi.fn() };
            await handlers.handleSearch(mockEvent as any);

            expect(consoleErrorSpy).toHaveBeenCalled();

            consoleErrorSpy.mockRestore();
        });
    });

    describe('handleClearSearch', () => {
        it('supprime tous les marqueurs de recherche', () => {
            const marker1 = { remove: vi.fn() };
            const marker2 = { remove: vi.fn() };
            mockParams.searchMarkersRef.current = [marker1, marker2];

            const handlers = createSearchHandlers(mockParams);
            handlers.handleClearSearch();

            expect(mockMapInstance.removeLayer).toHaveBeenCalledWith(marker1);
            expect(mockMapInstance.removeLayer).toHaveBeenCalledWith(marker2);
            expect(mockParams.searchMarkersRef.current.length).toBe(0);
        });

        it('ne fait rien si aucun marqueur n\'existe', () => {
            mockParams.searchMarkersRef.current = [];

            const handlers = createSearchHandlers(mockParams);
            handlers.handleClearSearch();

            expect(mockMapInstance.removeLayer).not.toHaveBeenCalled();
        });
    });
});
