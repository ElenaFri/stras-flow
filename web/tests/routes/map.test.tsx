import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import MapView from '../../app/routes/map';

// Mock complet de Leaflet
const mockMap = {
    setView: vi.fn().mockReturnThis(),
    on: vi.fn().mockReturnThis(),
    off: vi.fn().mockReturnThis(),
    getContainer: vi.fn().mockReturnValue({
        style: {},
        querySelector: vi.fn()
    }),
    latLngToContainerPoint: vi.fn().mockReturnValue({ x: 100, y: 100 }),
    remove: vi.fn()
};

const mockTileLayer = {
    addTo: vi.fn().mockReturnThis(),
    remove: vi.fn()
};

const mockMarker = {
    addTo: vi.fn().mockReturnThis(),
    bindTooltip: vi.fn().mockReturnThis(),
    on: vi.fn().mockReturnThis(),
    setTooltipContent: vi.fn(),
    remove: vi.fn()
};

vi.mock('leaflet', () => ({
    default: {
        map: vi.fn(() => mockMap),
        tileLayer: vi.fn(() => mockTileLayer),
        marker: vi.fn(() => mockMarker),
        divIcon: vi.fn(() => ({})),
        DomEvent: {
            stopPropagation: vi.fn()
        }
    }
}));

// Mock fetch
global.fetch = vi.fn();

// Mock window.alert
global.alert = vi.fn();

describe('MapView', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        
        // Mock fetch responses par défaut
        (global.fetch as any).mockImplementation((url: string) => {
            if (url.includes('/types')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => [
                        { id: 1, name: 'Barrière' },
                        { id: 2, name: 'Panneau' }
                    ]
                });
            }
            if (url.includes('/points')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => []
                });
            }
            if (url.includes('/equipments')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => []
                });
            }
            if (url.includes('map.osm')) {
                return Promise.resolve({
                    ok: true,
                    text: async () => '<?xml version="1.0"?><osm version="0.6"></osm>'
                });
            }
            return Promise.resolve({
                ok: true,
                json: async () => ({})
            });
        });
    });

    afterEach(() => {
        vi.clearAllTimers();
    });

    it('affiche un message de chargement côté serveur', () => {
        render(<MapView />);
        expect(screen.getByText('Chargement de la carte...')).toBeInTheDocument();
    });

    it('charge le composant client après montage', async () => {
        render(<MapView />);
        
        await waitFor(() => {
            // Vérifier que la barre de recherche est présente (signe que le composant s'est chargé)
            const searchInput = screen.queryByPlaceholderText(/recherche/i);
            expect(searchInput).toBeInTheDocument();
        }, { timeout: 10000 });
    });

    it('affiche la barre de recherche', async () => {
        render(<MapView />);
        
        await waitFor(() => {
            const searchInput = screen.getByPlaceholderText(/recherche/i);
            expect(searchInput).toBeInTheDocument();
        }, { timeout: 10000 });
    });

    it('affiche le bouton de mode placement', async () => {
        render(<MapView />);
        
        await waitFor(() => {
            const placementButton = screen.getByTitle(/activer le mode placement/i);
            expect(placementButton).toBeInTheDocument();
        }, { timeout: 10000 });
    });

    it('affiche les boutons d\'export', async () => {
        render(<MapView />);
        
        await waitFor(() => {
            const printButton = screen.getByText(/imprimer/i);
            const excelButton = screen.getByText(/exporter en excel/i);
            expect(printButton).toBeInTheDocument();
            expect(excelButton).toBeInTheDocument();
        }, { timeout: 10000 });
    });
});

describe('MapView - Interactions', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        
        (global.fetch as any).mockImplementation((url: string) => {
            if (url.includes('/types')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => [
                        { id: 1, name: 'Barrière' },
                        { id: 2, name: 'Panneau' }
                    ]
                });
            }
            if (url.includes('/points')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => []
                });
            }
            if (url.includes('/equipments')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => []
                });
            }
            if (url.includes('map.osm')) {
                return Promise.resolve({
                    ok: true,
                    text: async () => '<?xml version="1.0"?><osm version="0.6"></osm>'
                });
            }
            return Promise.resolve({
                ok: true,
                json: async () => ({})
            });
        });
    });

    it('charge les types d\'équipements au démarrage', async () => {
        render(<MapView />);
        
        await waitFor(() => {
            expect(global.fetch).toHaveBeenCalledWith(
                expect.stringContaining('/types')
            );
        }, { timeout: 10000 });
    });

    it('effectue des appels API au démarrage', async () => {
        render(<MapView />);
        
        // Attendre que le composant soit complètement monté
        await waitFor(() => {
            const searchInput = screen.getByPlaceholderText(/recherche/i);
            expect(searchInput).toBeInTheDocument();
        }, { timeout: 10000 });

        // Vérifier que des appels fetch ont été faits (sans être spécifique)
        expect(global.fetch).toHaveBeenCalled();
    });
});

describe('MapView - Gestion des erreurs', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('gère les erreurs de chargement des POIs', async () => {
        const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        
        (global.fetch as any).mockImplementation((url: string) => {
            if (url.includes('/points')) {
                return Promise.reject(new Error('API error'));
            }
            if (url.includes('map.osm')) {
                return Promise.resolve({
                    ok: true,
                    text: async () => '<?xml version="1.0"?><osm version="0.6"></osm>'
                });
            }
            if (url.includes('/types')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => []
                });
            }
            return Promise.resolve({
                ok: true,
                json: async () => []
            });
        });

        render(<MapView />);
        
        // L'interface devrait quand même se charger même si les POIs échouent
        await waitFor(() => {
            const searchInput = screen.queryByPlaceholderText(/recherche/i);
            expect(searchInput).toBeInTheDocument();
        }, { timeout: 10000 });

        consoleErrorSpy.mockRestore();
    });
});
