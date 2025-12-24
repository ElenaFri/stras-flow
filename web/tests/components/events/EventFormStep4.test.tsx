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
    geometry: "",
    onBack: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Rendu sans mode drawing", () => {
    it("affiche les instructions par défaut", () => {
      renderWithRouter(<EventFormStep4 {...defaultProps} />);
      expect(
        screen.getByText(/Définissez la zone de votre événement/)
      ).toBeInTheDocument();
    });

    it("affiche le bouton Retour", () => {
      renderWithRouter(<EventFormStep4 {...defaultProps} />);
      expect(screen.getByText("Retour")).toBeInTheDocument();
    });

    it("affiche le bouton Dessiner la zone si onStartDrawing fourni", () => {
      renderWithRouter(
        <EventFormStep4 {...defaultProps} onStartDrawing={vi.fn()} />
      );
      expect(screen.getByText("Dessiner la zone")).toBeInTheDocument();
    });

    it("n'affiche pas le bouton Dessiner si geometry existe", () => {
      const geometry = JSON.stringify({
        type: "Polygon",
        coordinates: [[[7.75, 48.58]]],
      });
      
      renderWithRouter(
        <EventFormStep4 {...defaultProps} geometry={geometry} onStartDrawing={vi.fn()} />
      );
      
      expect(screen.queryByText("Dessiner la zone")).not.toBeInTheDocument();
    });
  });

  describe("Mode zone drawing", () => {
    it("affiche les instructions de dessin en mode drawing", () => {
      const props = {
        ...defaultProps,
        searchParams: new URLSearchParams(),
        onGeometrySave: vi.fn(),
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      expect(
        screen.getByText(/Définissez la zone à sécuriser/)
      ).toBeInTheDocument();
    });

    it("affiche le composant ZoneDrawingMap en mode drawing", () => {
      const props = {
        ...defaultProps,
        searchParams: new URLSearchParams(),
        onGeometrySave: vi.fn(),
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      expect(screen.getByTestId("zone-drawing-map")).toBeInTheDocument();
    });

    it("appelle onGeometrySave avec les coordonnées", () => {
      const onGeometrySave = vi.fn();
      const props = {
        ...defaultProps,
        searchParams: new URLSearchParams(),
        onGeometrySave,
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      fireEvent.click(screen.getByText("Draw Zone"));
      
      expect(onGeometrySave).toHaveBeenCalled();
      const params = onGeometrySave.mock.calls[0][0] as URLSearchParams;
      const geometry = params.get("geometry");
      expect(geometry).toBeTruthy();
      
      const parsed = JSON.parse(geometry!);
      expect(parsed.type).toBe("Polygon");
      expect(parsed.coordinates).toBeDefined();
    });

    it("parse la géométrie existante", () => {
      const existingGeometry = JSON.stringify({
        type: "Polygon",
        coordinates: [[[7.75, 48.58], [7.76, 48.58], [7.76, 48.59], [7.75, 48.58]]],
      });
      
      const props = {
        ...defaultProps,
        geometry: existingGeometry,
        searchParams: new URLSearchParams(),
        onGeometrySave: vi.fn(),
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      expect(screen.getByText("Has initial zone")).toBeInTheDocument();
    });

    it("gère une géométrie invalide", () => {
      const props = {
        ...defaultProps,
        geometry: "invalid json",
        searchParams: new URLSearchParams(),
        onGeometrySave: vi.fn(),
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      // Ne devrait pas crasher
      expect(screen.getByTestId("zone-drawing-map")).toBeInTheDocument();
    });

    it("gère une géométrie vide", () => {
      const props = {
        ...defaultProps,
        geometry: "",
        searchParams: new URLSearchParams(),
        onGeometrySave: vi.fn(),
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      expect(screen.queryByText("Has initial zone")).not.toBeInTheDocument();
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

  describe("Bouton Commencer le tracé", () => {
    it("appelle onStartDrawing quand fourni", () => {
      const onStartDrawing = vi.fn();
      const props = {
        ...defaultProps,
        onStartDrawing,
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      fireEvent.click(screen.getByText("Dessiner la zone"));
      
      expect(onStartDrawing).toHaveBeenCalledTimes(1);
    });
  });

  describe("Affichage du bouton Créer", () => {
    it("affiche le bouton Créer l'événement si geometry existe", () => {
      const geometry = JSON.stringify({
        type: "Polygon",
        coordinates: [[[7.75, 48.58]]],
      });
      
      renderWithRouter(<EventFormStep4 {...defaultProps} geometry={geometry} />);
      
      expect(screen.getByText("Créer l'événement")).toBeInTheDocument();
    });
  });

  describe("Cas limites", () => {
    it("gère des coordonnées multiples", () => {
      const onGeometrySave = vi.fn();
      const props = {
        ...defaultProps,
        searchParams: new URLSearchParams(),
        onGeometrySave,
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      fireEvent.click(screen.getByText("Draw Zone"));
      
      const params = onGeometrySave.mock.calls[0][0] as URLSearchParams;
      const geometry = JSON.parse(params.get("geometry")!);
      
      expect(geometry.coordinates[0].length).toBeGreaterThan(3);
    });

    it("détecte le mode drawing avec onGeometrySave et searchParams", () => {
      const props = {
        ...defaultProps,
        searchParams: new URLSearchParams(),
        onGeometrySave: vi.fn(),
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      expect(screen.getByTestId("zone-drawing-map")).toBeInTheDocument();
    });

    it("n'affiche pas ZoneDrawingMap sans onGeometrySave", () => {
      const props = {
        ...defaultProps,
        searchParams: new URLSearchParams(),
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      expect(screen.queryByTestId("zone-drawing-map")).not.toBeInTheDocument();
    });

    it("n'affiche pas ZoneDrawingMap sans searchParams", () => {
      const props = {
        ...defaultProps,
        onGeometrySave: vi.fn(),
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      expect(screen.queryByTestId("zone-drawing-map")).not.toBeInTheDocument();
    });
  });
});
