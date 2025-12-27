import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { EventFormStep4 } from "~/components/events/EventFormStep4";

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    Form: ({ children, onSubmit, method, ...props }: any) => (
      <form onSubmit={onSubmit} method={method} {...props}>
        {children}
      </form>
    ),
  };
});

vi.mock("~/components/map/ZoneDrawingMap", () => ({
  ZoneDrawingMap: ({ onZoneDrawn, initialZone }: any) => (
    <div data-testid="zone-drawing-map">
      <button onClick={() => onZoneDrawn([[7.75, 48.58], [7.76, 48.58], [7.76, 48.59], [7.75, 48.59], [7.75, 48.58]])}>
        Draw Zone
      </button>
      {initialZone && <span>Has initial zone</span>}
    </div>
  ),
}));

const renderWithRouter = (component: React.ReactElement) => {
  return render(<MemoryRouter>{component}</MemoryRouter>);
};

describe("EventFormStep4", () => {
  const defaultProps = {
    name: "Mon Événement",
    startDate: "2025-01-15",
    endDate: "2025-01-20",
    description: "Description test",
    securityZones: [],
    currentZoneName: "",
    onBack: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Rendu sans mode drawing", () => {
    it("affiche les instructions par défaut sans zones", () => {
      renderWithRouter(<EventFormStep4 {...defaultProps} />);
      expect(
        screen.getByText(/Définissez au moins une géométrie/)
      ).toBeInTheDocument();
    });

    it("affiche le bouton Retour", () => {
      renderWithRouter(<EventFormStep4 {...defaultProps} />);
      expect(screen.getByText("Retour")).toBeInTheDocument();
    });

    it("affiche le bouton Ajouter une zone", () => {
      renderWithRouter(<EventFormStep4 {...defaultProps} />);
      expect(screen.getByText("Ajouter une géométrie")).toBeInTheDocument();
    });

    it("affiche les zones créées", () => {
      const props = {
        ...defaultProps,
        securityZones: [{
          name: "Zone 1",
          geometry: {
            type: "Polygon" as const,
            coordinates: [[[7.75, 48.58], [7.76, 48.58], [7.76, 48.59], [7.75, 48.59], [7.75, 48.58]]],
          },
          color: "#8A33A6"
        }]
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      expect(screen.getByText(/Zone 1/)).toBeInTheDocument();
      expect(screen.getByText(/1 géométrie créée/)).toBeInTheDocument();
    });

    it("affiche plusieurs zones créées", () => {
      const props = {
        ...defaultProps,
        securityZones: [
          {
            name: "Zone A",
            geometry: {
              type: "Polygon" as const,
              coordinates: [[[7.75, 48.58], [7.76, 48.58], [7.76, 48.59], [7.75, 48.59], [7.75, 48.58]]],
            },
            color: "#FF5733"
          },
          {
            name: "Zone B",
            geometry: {
              type: "Polygon" as const,
              coordinates: [[[7.77, 48.60], [7.78, 48.60], [7.78, 48.61], [7.77, 48.61], [7.77, 48.60]]],
            },
            color: "#33FF57"
          }
        ]
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      expect(screen.getByText(/Zone A/)).toBeInTheDocument();
      expect(screen.getByText(/Zone B/)).toBeInTheDocument();
      expect(screen.getByText(/2 géométries créées/)).toBeInTheDocument();
    });

    it("affiche le bouton Créer l'événement si au moins une zone existe", () => {
      const props = {
        ...defaultProps,
        securityZones: [{
          name: "Zone Test",
          geometry: {
            type: "Polygon" as const,
            coordinates: [[[7.75, 48.58], [7.76, 48.58], [7.76, 48.59], [7.75, 48.59], [7.75, 48.58]]],
          },
          color: "#8A33A6"
        }]
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      expect(screen.getByText("✓ Créer l'événement")).toBeInTheDocument();
    });
  });

  describe("Mode zone drawing", () => {
    it("affiche le composant ZoneDrawingMap en mode drawing", () => {
      const searchParams = new URLSearchParams();
      searchParams.set("drawing", "true");
      const props = {
        ...defaultProps,
        currentZoneName: "Ma Zone",
        searchParams,
        onZonesUpdate: vi.fn(),
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      expect(screen.getByTestId("zone-drawing-map")).toBeInTheDocument();
      expect(screen.getByText(/Définissez la géométrie "Ma Zone"/)).toBeInTheDocument();
    });

    it("appelle onZonesUpdate après avoir dessiné une zone", () => {
      const onZonesUpdate = vi.fn();
      const searchParams = new URLSearchParams();
      searchParams.set("drawing", "true");
      const props = {
        ...defaultProps,
        currentZoneName: "Zone Test",
        searchParams,
        onZonesUpdate,
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      fireEvent.click(screen.getByText("Draw Zone"));
      
      expect(onZonesUpdate).toHaveBeenCalled();
      const params = onZonesUpdate.mock.calls[0][0] as URLSearchParams;
      const zonesStr = params.get("securityZones");
      expect(zonesStr).toBeTruthy();
      
      const zones = JSON.parse(zonesStr!);
      expect(zones).toHaveLength(1);
      expect(zones[0].name).toBe("Zone Test");
      expect(zones[0].geometry.type).toBe("Polygon");
    });

    it("ne passe pas en mode drawing sans searchParams", () => {
      const props = {
        ...defaultProps,
        currentZoneName: "Zone Test",
        onZonesUpdate: vi.fn(),
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      expect(screen.queryByTestId("zone-drawing-map")).not.toBeInTheDocument();
    });

    it("ne passe pas en mode drawing si drawing !== 'true'", () => {
      const searchParams = new URLSearchParams();
      searchParams.set("drawing", "false");
      const props = {
        ...defaultProps,
        currentZoneName: "Zone Test",
        searchParams,
        onZonesUpdate: vi.fn(),
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      expect(screen.queryByTestId("zone-drawing-map")).not.toBeInTheDocument();
    });
  });

  describe("Bouton Retour", () => {
    it("appelle onBack", () => {
      const onBack = vi.fn();
      renderWithRouter(<EventFormStep4 {...defaultProps} onBack={onBack} />);
      
      fireEvent.click(screen.getByText("Retour"));
      
      expect(onBack).toHaveBeenCalledTimes(1);
    });
  });
});
