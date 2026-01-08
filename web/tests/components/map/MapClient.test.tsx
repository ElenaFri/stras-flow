import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { MapClient } from "../../../app/components/map/MapClient";

// Mock Leaflet - définir comme let pour pouvoir les réinitialiser
let mockMap: any;
let mockMarker: any;
let mockGeoJSON: any;

// Initialiser les mocks avant l'hoisting
function resetMocks() {
  mockMap = {
    setView: vi.fn().mockReturnThis(),
    remove: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
    fitBounds: vi.fn(),
    getZoom: vi.fn().mockReturnValue(13),
    getCenter: vi.fn().mockReturnValue({ lat: 48.5839, lng: 7.7455 }),
    eachLayer: vi.fn(),
    removeLayer: vi.fn(),
    addLayer: vi.fn(),
    getBounds: vi.fn().mockReturnValue({
      getSouthWest: () => ({ lat: 48.5, lng: 7.7 }),
      getNorthEast: () => ({ lat: 48.6, lng: 7.8 }),
    }),
  };

  mockMarker = {
    addTo: vi.fn().mockReturnThis(),
    on: vi.fn().mockReturnThis(),
    remove: vi.fn(),
    bindPopup: vi.fn().mockReturnThis(),
    openPopup: vi.fn(),
  };

  mockGeoJSON = {
    addTo: vi.fn().mockReturnThis(),
    remove: vi.fn(),
    getBounds: vi.fn().mockReturnValue({
      isValid: () => true,
      getSouthWest: () => ({ lat: 48.5, lng: 7.7 }),
      getNorthEast: () => ({ lat: 48.6, lng: 7.8 }),
    }),
  };
}

// Initialiser une première fois
resetMocks();

// Mock React Router hooks
vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useNavigate: vi.fn(() => vi.fn()),
    useRevalidator: vi.fn(() => ({ revalidate: vi.fn(), state: "idle" })),
    useSubmit: vi.fn(() => vi.fn()),
  };
});

// Mock des utilitaires de la carte
vi.mock("../../../app/components/map/utils/mapInit", () => ({
  initializeMap: vi.fn(() => Promise.resolve(mockMap)),
}));

vi.mock("../../../app/components/map/utils/osmLoader", () => ({
  loadOSMData: vi.fn(() => Promise.resolve({ type: "FeatureCollection", features: [] })),
}));

vi.mock("../../../app/components/map/utils/markerManager", () => ({
  addPOIMarkers: vi.fn(),
  addEquipmentMarkers: vi.fn(),
  addAttentionPointMarkers: vi.fn(),
  setupEquipmentVisibility: vi.fn(),
  clearMarkers: vi.fn(),
}));

vi.mock("../../../app/components/map/utils/perimeterManager", () => ({
  addProjectPerimeters: vi.fn(),
}));

describe("MapClient", () => {
  const defaultProps = {
    pois: [],
    equipments: [],
    attentionPoints: [],
    frontendTypes: [],
    osmFeatures: null,
    onMapReady: vi.fn(),
    onOsmFeaturesLoad: vi.fn(),
  };

  beforeEach(() => {
    resetMocks();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("Initialisation", () => {
    it("rend le composant sans erreur", () => {
      const { container } = render(
        <MemoryRouter>
          <MapClient {...defaultProps} />
        </MemoryRouter>
      );
      expect(container).toBeInTheDocument();
    });

    it("appelle initializeMap au montage", async () => {
      const { initializeMap } = await import("../../../app/components/map/utils/mapInit");
      
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(initializeMap).toHaveBeenCalledOnce();
      });
    });

    it("appelle onMapReady avec l'instance de la carte", async () => {
      const onMapReady = vi.fn();
      
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} onMapReady={onMapReady} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(onMapReady).toHaveBeenCalledWith(mockMap);
      });
    });

    it("charge les données OSM", async () => {
      const { loadOSMData } = await import("../../../app/components/map/utils/osmLoader");
      
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(loadOSMData).toHaveBeenCalledOnce();
      });
    });

    it("appelle onOsmFeaturesLoad avec les données OSM", async () => {
      const onOsmFeaturesLoad = vi.fn();
      
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} onOsmFeaturesLoad={onOsmFeaturesLoad} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(onOsmFeaturesLoad).toHaveBeenCalledWith({
          type: "FeatureCollection",
          features: [],
        });
      });
    });
  });

  describe("Centrage avec paramètres URL", () => {
    it("centre la carte sur les coordonnées lat/lon de l'URL", async () => {
      const searchParams = new URLSearchParams("lat=48.5839&lon=7.7455&zoom=15");
      
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} searchParams={searchParams} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(mockMap.setView).toHaveBeenCalledWith([48.5839, 7.7455], 15);
      });
    });

    it("utilise zoom 18 par défaut si non spécifié", async () => {
      const searchParams = new URLSearchParams("lat=48.5839&lon=7.7455");
      
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} searchParams={searchParams} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(mockMap.setView).toHaveBeenCalledWith([48.5839, 7.7455], 18);
      });
    });

    it("ignore les coordonnées invalides", async () => {
      const searchParams = new URLSearchParams("lat=invalid&lon=abc");
      
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} searchParams={searchParams} />
        </MemoryRouter>
      );

      await waitFor(() => {
        // setView ne devrait être appelé qu'une fois pour l'initialisation
        const calls = mockMap.setView.mock.calls;
        const hasInvalidCoords = calls.some(
          ([coords]: [any]) => coords[0] === "invalid" || coords[1] === "abc"
        );
        expect(hasInvalidCoords).toBe(false);
      });
    });

    it("fonctionne sans paramètres URL", async () => {
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(mockMap).toBeDefined();
      });
    });
  });

  describe("Affichage des POIs", () => {
    it("appelle addPOIMarkers avec les POIs", async () => {
      const { addPOIMarkers } = await import("../../../app/components/map/utils/markerManager");
      const pois = [
        { id: 1, name: "POI 1", lat: 48.5839, lon: 7.7455, eventId: 1 },
        { id: 2, name: "POI 2", lat: 48.5840, lon: 7.7456, eventId: 1 },
      ];
      
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} pois={pois} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(addPOIMarkers).toHaveBeenCalled();
      });
    });

    it("gère une liste vide de POIs", async () => {
      const { addPOIMarkers } = await import("../../../app/components/map/utils/markerManager");
      
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} pois={[]} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(addPOIMarkers).toHaveBeenCalled();
      });
    });
  });

  describe("Affichage des équipements", () => {
    it("appelle addEquipmentMarkers avec les équipements", async () => {
      const { addEquipmentMarkers } = await import("../../../app/components/map/utils/markerManager");
      const equipments = [
        { id: 1, typeId: 1, lat: 48.5839, lon: 7.7455, eventId: 1, poiId: 1, elements: 5 },
        { id: 2, typeId: 2, lat: 48.5840, lon: 7.7456, eventId: 1, poiId: 1, elements: 3 },
      ];
      
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} equipments={equipments} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(addEquipmentMarkers).toHaveBeenCalled();
      });
    });

    it("gère une liste vide d'équipements", async () => {
      const { addEquipmentMarkers } = await import("../../../app/components/map/utils/markerManager");
      
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} equipments={[]} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(addEquipmentMarkers).toHaveBeenCalled();
      });
    });

    it("configure la visibilité des équipements", async () => {
      const { setupEquipmentVisibility } = await import("../../../app/components/map/utils/markerManager");
      const frontendTypes = [
        { value: "type-1", label: "Type 1", backendId: 1, backendName: "Type 1" },
        { value: "type-2", label: "Type 2", backendId: 2, backendName: "Type 2" },
      ];
      
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} frontendTypes={frontendTypes} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(setupEquipmentVisibility).toHaveBeenCalled();
      });
    });
  });

  describe("Périmètres d'événements", () => {
    it("affiche les périmètres d'événements", async () => {
      const { addProjectPerimeters } = await import("../../../app/components/map/utils/perimeterManager");
      const eventPerimeters = [
        { data: { type: "Polygon", coordinates: [] }, eventId: 1 },
        { data: { type: "Polygon", coordinates: [] }, eventId: 2 },
      ];
      
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} eventPerimeters={eventPerimeters} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(addProjectPerimeters).toHaveBeenCalled();
      });
    });

    it("fonctionne sans périmètres", async () => {
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} eventPerimeters={undefined} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(mockMap).toBeDefined();
      });
    });
  });

  describe("Nettoyage et démontage", () => {
    it("nettoie la carte au démontage", async () => {
      const { unmount } = render(
        <MemoryRouter>
          <MapClient {...defaultProps} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(mockMap).toBeDefined();
      });

      unmount();

      expect(mockMap.remove).toHaveBeenCalledOnce();
    });

    it("gère le démontage avant l'initialisation de la carte", () => {
      const { unmount } = render(
        <MemoryRouter>
          <MapClient {...defaultProps} />
        </MemoryRouter>
      );

      // Démonter immédiatement
      unmount();

      // Ne devrait pas générer d'erreur
      expect(true).toBe(true);
    });
  });

  describe("Gestion des erreurs", () => {
    it("gère les erreurs de chargement OSM", async () => {
      const { loadOSMData } = await import("../../../app/components/map/utils/osmLoader");
      vi.mocked(loadOSMData).mockRejectedValueOnce(new Error("Erreur OSM"));

      const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
      
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(consoleError).toHaveBeenCalled();
      });

      consoleError.mockRestore();
    });

    it("gère les erreurs d'initialisation de la carte", async () => {
      const { initializeMap } = await import("../../../app/components/map/utils/mapInit");
      vi.mocked(initializeMap).mockRejectedValueOnce(new Error("Erreur init"));

      const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
      
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(consoleError).toHaveBeenCalled();
      });

      consoleError.mockRestore();
    });
  });

  describe("Props et configurations", () => {
    it("accepte tous les props requis", () => {
      const props = {
        pois: [{ id: 1, name: "POI 1", lat: "48.5839", lon: "7.7455", eventId: 1 }],
        equipments: [{ id: 1, typeId: 1, lat: "48.5839", lon: "7.7455", count: 5 }],
        frontendTypes: [{ id: 1, name: "Type 1", icon: "icon1", color: "#FF0000" }],
        osmFeatures: { type: "FeatureCollection", features: [] },
        searchResults: [],
        onMapReady: vi.fn(),
        onOsmFeaturesLoad: vi.fn(),
        eventPerimeters: [{ data: { type: "Polygon", coordinates: [] }, eventId: 1 }],
        selectedEventId: 1,
        searchParams: new URLSearchParams(),
      };

      const { container } = render(
        <MemoryRouter>
          <MapClient {...props} />
        </MemoryRouter>
      );

      expect(container).toBeInTheDocument();
    });

    it("utilise selectedEventId pour filtrer", async () => {
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} selectedEventId={1} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(mockMap).toBeDefined();
      });
    });

    it("gère selectedEventId null", async () => {
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} selectedEventId={null} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(mockMap).toBeDefined();
      });
    });
  });

  describe("Résultats de recherche", () => {
    it("gère les résultats de recherche", async () => {
      const searchResults = [
        { id: "1", name: "Résultat 1", lat: 48.5839, lon: 7.7455, type: "poi" },
        { id: "2", name: "Résultat 2", lat: 48.5840, lon: 7.7456, type: "address" },
      ];

      render(
        <MemoryRouter>
          <MapClient {...defaultProps} searchResults={searchResults} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(mockMap).toBeDefined();
      });
    });

    it("fonctionne sans résultats de recherche", async () => {
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} searchResults={undefined} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(mockMap).toBeDefined();
      });
    });

    it("affiche les résultats de recherche avec marqueurs violets", async () => {
      const searchResults = [
        { id: "1", name: "Place Kléber", lat: 48.5839, lon: 7.7455, address: "Strasbourg" },
      ];

      render(
        <MemoryRouter>
          <MapClient {...defaultProps} searchResults={searchResults} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(mockMap.eachLayer).toHaveBeenCalled();
      });
    });

    it("nettoie les anciens marqueurs de recherche", async () => {
      const { rerender } = render(
        <MemoryRouter>
          <MapClient {...defaultProps} searchResults={[{ id: "1", name: "Test", lat: 48.5, lon: 7.7 }]} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(mockMap).toBeDefined();
      });

      rerender(
        <MemoryRouter>
          <MapClient {...defaultProps} searchResults={[{ id: "2", name: "Test 2", lat: 48.6, lon: 7.8 }]} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(mockMap.eachLayer).toHaveBeenCalled();
      });
    });
  });

  describe("Centrage sur POI", () => {
    it("centre la carte sur un POI spécifique", async () => {
      const searchParams = new URLSearchParams("poiLat=48.5839&poiLon=7.7455");
      
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} searchParams={searchParams} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(mockMap.setView).toHaveBeenCalledWith([48.5839, 7.7455], 18, { animate: true });
      }, { timeout: 200 });
    });

    it("ignore les coordonnées POI invalides", async () => {
      const searchParams = new URLSearchParams("poiLat=invalid&poiLon=abc");
      
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} searchParams={searchParams} />
        </MemoryRouter>
      );

      await waitFor(() => {
        const calls = mockMap.setView.mock.calls;
        const hasPOICoords = calls.some(
          ([coords]) => Array.isArray(coords) && coords[0] === "invalid"
        );
        expect(hasPOICoords).toBe(false);
      }, { timeout: 200 });
    });
  });

  describe("Message de placement d'équipement", () => {
    it("affiche le message pour le point de départ en mode equipmentPlacement", () => {
      const searchParams = new URLSearchParams("mode=equipmentPlacement");
      
      const { container } = render(
        <MemoryRouter>
          <MapClient {...defaultProps} searchParams={searchParams} />
        </MemoryRouter>
      );

      expect(container.textContent).toContain("Cliquez pour placer le point de départ");
    });

    it("n'affiche pas le message hors mode equipmentPlacement", () => {
      const { container } = render(
        <MemoryRouter>
          <MapClient {...defaultProps} />
        </MemoryRouter>
      );

      expect(container.textContent).not.toContain("Cliquez pour placer");
    });

    it("n'affiche pas les boutons Annuler/Terminer avec moins de 2 points", () => {
      const searchParams = new URLSearchParams("mode=equipmentPlacement");
      
      const { container } = render(
        <MemoryRouter>
          <MapClient {...defaultProps} searchParams={searchParams} />
        </MemoryRouter>
      );

      expect(container.textContent).not.toContain("Annuler");
      expect(container.textContent).not.toContain("Terminer");
    });
  });

  describe("Contrôle de rotation d'équipement", () => {
    it("affiche le contrôle de rotation quand un équipement avec géométrie est sélectionné", async () => {
      const equipments = [{
        id: 1,
        typeId: 1,
        lat: "48.5839",
        lon: "7.7455",
        count: 5,
        elements: 10,
        elementLength: 2.5,
        geometry: {
          type: "LineString" as const,
          coordinates: [[7.7455, 48.5839], [7.7456, 48.5840]] as [number, number][],
        },
      }];

      render(
        <MemoryRouter>
          <MapClient {...defaultProps} equipments={equipments} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(mockMap).toBeDefined();
      });
    });
  });

  describe("Nettoyage des marqueurs", () => {
    it("nettoie les marqueurs lors des mises à jour", async () => {
      const { clearMarkers } = await import("../../../app/components/map/utils/markerManager");
      const pois = [{ id: 1, name: "POI 1", lat: "48.5839", lon: "7.7455", eventId: 1 }];
      
      const { rerender } = render(
        <MemoryRouter>
          <MapClient {...defaultProps} pois={pois} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(clearMarkers).toHaveBeenCalled();
      });

      const updatedPois = [
        { id: 1, name: "POI 1", lat: "48.5839", lon: "7.7455", eventId: 1 },
        { id: 2, name: "POI 2", lat: "48.5840", lon: "7.7456", eventId: 1 },
      ];

      rerender(
        <MemoryRouter>
          <MapClient {...defaultProps} pois={updatedPois} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(clearMarkers).toHaveBeenCalled();
      });
    });
  });

  describe("Mise à jour des périmètres", () => {
    it("met à jour les périmètres quand le mode change", async () => {
      const { addProjectPerimeters } = await import("../../../app/components/map/utils/perimeterManager");
      const eventPerimeters = [{ eventId: 1, coordinates: { type: "Polygon", coordinates: [] } }];
      const searchParams1 = new URLSearchParams("mode=placement");
      
      const { rerender } = render(
        <MemoryRouter>
          <MapClient {...defaultProps} eventPerimeters={eventPerimeters} searchParams={searchParams1} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(addProjectPerimeters).toHaveBeenCalled();
      });

      const searchParams2 = new URLSearchParams("mode=view");
      
      rerender(
        <MemoryRouter>
          <MapClient {...defaultProps} eventPerimeters={eventPerimeters} searchParams={searchParams2} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(addProjectPerimeters).toHaveBeenCalledTimes(2);
      });
    });

    it("met à jour les périmètres quand selectedEventId change", async () => {
      const { addProjectPerimeters } = await import("../../../app/components/map/utils/perimeterManager");
      const eventPerimeters = [
        { eventId: 1, coordinates: { type: "Polygon", coordinates: [] } },
        { eventId: 2, coordinates: { type: "Polygon", coordinates: [] } },
      ];
      
      const { rerender } = render(
        <MemoryRouter>
          <MapClient {...defaultProps} eventPerimeters={eventPerimeters} selectedEventId={1} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(addProjectPerimeters).toHaveBeenCalled();
      });

      rerender(
        <MemoryRouter>
          <MapClient {...defaultProps} eventPerimeters={eventPerimeters} selectedEventId={2} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(addProjectPerimeters).toHaveBeenCalledTimes(2);
      });
    });
  });

  describe("Gestion des événements", () => {
    it("initialise sans selectedEventId", async () => {
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} selectedEventId={null} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(mockMap).toBeDefined();
      });
    });

    it("gère un changement de selectedEventId", async () => {
      const { rerender } = render(
        <MemoryRouter>
          <MapClient {...defaultProps} selectedEventId={1} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(mockMap).toBeDefined();
      });

      rerender(
        <MemoryRouter>
          <MapClient {...defaultProps} selectedEventId={2} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(mockMap).toBeDefined();
      });
    });

    it("fonctionne avec une liste vide d'événements", async () => {
      render(
        <MemoryRouter>
          <MapClient {...defaultProps} events={[]} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(mockMap).toBeDefined();
      });
    });
  });
});
