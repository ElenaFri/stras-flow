import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { EventFormStep4 } from "~/components/events/EventFormStep4";
import { mockToast } from "../../testHelpers/toastHelpers";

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
  ZoneDrawingMap: ({ onZoneDrawn, initialZone, geometryType }: any) => (
    <div data-testid="zone-drawing-map" data-geometry-type={geometryType}>
      <button onClick={() => {
        const coords = geometryType === "LineString"
          ? [[7.75, 48.58], [7.76, 48.58], [7.76, 48.59]]
          : [[7.75, 48.58], [7.76, 48.58], [7.76, 48.59], [7.75, 48.59], [7.75, 48.58]];
        onZoneDrawn(coords);
      }}>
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

    it("passe geometryType='Polygon' pour les zones de sécurité", () => {
      const searchParams = new URLSearchParams();
      searchParams.set("drawing", "true");
      searchParams.set("currentZoneType", "ZONE");
      const props = {
        ...defaultProps,
        currentZoneName: "Ma Zone",
        searchParams,
        onZonesUpdate: vi.fn(),
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      const map = screen.getByTestId("zone-drawing-map");
      expect(map).toHaveAttribute("data-geometry-type", "Polygon");
    });

    it("passe geometryType='LineString' pour les parcours", () => {
      const searchParams = new URLSearchParams();
      searchParams.set("drawing", "true");
      searchParams.set("currentZoneType", "PARCOURS");
      const props = {
        ...defaultProps,
        currentZoneName: "Mon Parcours",
        searchParams,
        onZonesUpdate: vi.fn(),
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      const map = screen.getByTestId("zone-drawing-map");
      expect(map).toHaveAttribute("data-geometry-type", "LineString");
    });

    it("crée une géométrie LineString pour les parcours", () => {
      const onZonesUpdate = vi.fn();
      const searchParams = new URLSearchParams();
      searchParams.set("drawing", "true");
      searchParams.set("currentZoneType", "PARCOURS");
      searchParams.set("currentStartTime", "2025-01-15T10:00");
      searchParams.set("currentSpeedMin", "5");
      searchParams.set("currentSpeedMax", "15");
      const props = {
        ...defaultProps,
        currentZoneName: "Parcours 5km",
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
      expect(zones[0].name).toBe("Parcours 5km");
      expect(zones[0].type).toBe("PARCOURS");
      expect(zones[0].geometry.type).toBe("LineString");
      expect(zones[0].geometry.coordinates).toEqual([[7.75, 48.58], [7.76, 48.58], [7.76, 48.59]]);
      expect(zones[0].startTime).toBe("2025-01-15T10:00");
      expect(zones[0].speedMin).toBe(5);
      expect(zones[0].speedMax).toBe(15);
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

  describe("Ajout de zone", () => {
    it("affiche le formulaire de nom quand on clique sur Ajouter une géométrie", () => {
      renderWithRouter(<EventFormStep4 {...defaultProps} />);
      
      fireEvent.click(screen.getByText("Ajouter une géométrie"));
      
      expect(screen.getByPlaceholderText(/Ex: Zone de départ/)).toBeInTheDocument();
      expect(screen.getByText("Commencer le dessin")).toBeInTheDocument();
    });

    it("affiche 'Ajouter une autre géométrie' quand des zones existent", () => {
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
      
      expect(screen.getByText("Ajouter une autre géométrie")).toBeInTheDocument();
    });

    it("permet d'annuler l'ajout de zone", () => {
      renderWithRouter(<EventFormStep4 {...defaultProps} />);
      
      fireEvent.click(screen.getByText("Ajouter une géométrie"));
      expect(screen.getByText("Annuler")).toBeInTheDocument();
      
      fireEvent.click(screen.getByText("Annuler"));
      expect(screen.queryByText("Annuler")).not.toBeInTheDocument();
    });

    it("alerte si le nom est vide lors du démarrage du dessin", () => {
      const { toastSpy, cleanup } = mockToast();
      renderWithRouter(<EventFormStep4 {...defaultProps} />);
      
      fireEvent.click(screen.getByText("Ajouter une géométrie"));
      fireEvent.click(screen.getByText("Commencer le dessin"));
      
      expect(toastSpy).toHaveBeenCalledWith("Veuillez donner un nom à la géométrie", "warning");
      cleanup();
    });

    it("appelle onZonesUpdate avec les bons paramètres lors du démarrage du dessin", () => {
      const onZonesUpdate = vi.fn();
      renderWithRouter(<EventFormStep4 {...defaultProps} onZonesUpdate={onZonesUpdate} />);
      
      fireEvent.click(screen.getByText("Ajouter une géométrie"));
      
      const nameInput = screen.getByPlaceholderText(/Ex: Zone de départ/);
      fireEvent.change(nameInput, { target: { value: "Ma Zone Test" } });
      
      fireEvent.click(screen.getByText("Commencer le dessin"));
      
      expect(onZonesUpdate).toHaveBeenCalled();
      const params = onZonesUpdate.mock.calls[0][0] as URLSearchParams;
      expect(params.get("currentZoneName")).toBe("Ma Zone Test");
      expect(params.get("drawing")).toBe("true");
    });
  });

  describe("Configuration de la zone", () => {
    it("permet de changer le type de zone", () => {
      renderWithRouter(<EventFormStep4 {...defaultProps} />);
      
      fireEvent.click(screen.getByText("Ajouter une géométrie"));
      
      const typeSelect = screen.getByDisplayValue("Zone de sécurité");
      fireEvent.change(typeSelect, { target: { value: "PARCOURS" } });
      
      expect(screen.getByDisplayValue("Parcours")).toBeInTheDocument();
    });

    it("affiche les champs spécifiques aux parcours", () => {
      renderWithRouter(<EventFormStep4 {...defaultProps} />);
      
      fireEvent.click(screen.getByText("Ajouter une géométrie"));
      
      const typeSelect = screen.getByDisplayValue("Zone de sécurité");
      fireEvent.change(typeSelect, { target: { value: "PARCOURS" } });
      
      expect(screen.getByText(/Date et heure de début/)).toBeInTheDocument();
      expect(screen.getByText(/Vitesse du plus rapide/)).toBeInTheDocument();
      expect(screen.getByText(/Vitesse du plus lent/)).toBeInTheDocument();
    });

    it("valide les champs obligatoires pour les parcours - startTime manquant", () => {
      const { toastSpy, cleanup } = mockToast();
      renderWithRouter(<EventFormStep4 {...defaultProps} />);
      
      fireEvent.click(screen.getByText("Ajouter une géométrie"));
      
      const nameInput = screen.getByPlaceholderText(/Ex: Zone de départ/);
      fireEvent.change(nameInput, { target: { value: "Parcours 5km" } });
      
      const typeSelect = screen.getByDisplayValue("Zone de sécurité");
      fireEvent.change(typeSelect, { target: { value: "PARCOURS" } });
      
      fireEvent.click(screen.getByText("Commencer le dessin"));
      
      expect(toastSpy).toHaveBeenCalledWith("Veuillez indiquer la date et heure de début du parcours", "warning");
      cleanup();
    });
  });

  describe("Suppression de zone", () => {
    it("permet de supprimer une zone", () => {
      const onZonesUpdate = vi.fn();
      const props = {
        ...defaultProps,
        securityZones: [{
          name: "Zone à supprimer",
          geometry: {
            type: "Polygon" as const,
            coordinates: [[[7.75, 48.58], [7.76, 48.58], [7.76, 48.59], [7.75, 48.59], [7.75, 48.58]]],
          },
          color: "#8A33A6"
        }],
        onZonesUpdate
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      fireEvent.click(screen.getByText("Supprimer"));
      
      expect(onZonesUpdate).toHaveBeenCalled();
      const params = onZonesUpdate.mock.calls[0][0] as URLSearchParams;
      const zones = JSON.parse(params.get("securityZones")!);
      expect(zones).toHaveLength(0);
    });

    it("supprime la bonne zone parmi plusieurs", () => {
      const onZonesUpdate = vi.fn();
      const props = {
        ...defaultProps,
        securityZones: [
          {
            name: "Zone A",
            geometry: {
              type: "Polygon" as const,
              coordinates: [[[7.75, 48.58], [7.76, 48.58], [7.76, 48.59], [7.75, 48.59], [7.75, 48.58]]],
            },
            color: "#FF0000"
          },
          {
            name: "Zone B",
            geometry: {
              type: "Polygon" as const,
              coordinates: [[[7.77, 48.60], [7.78, 48.60], [7.78, 48.61], [7.77, 48.61], [7.77, 48.60]]],
            },
            color: "#00FF00"
          }
        ],
        onZonesUpdate
      };
      
      renderWithRouter(<EventFormStep4 {...props} />);
      
      const deleteButtons = screen.getAllByText("Supprimer");
      fireEvent.click(deleteButtons[0]);
      
      expect(onZonesUpdate).toHaveBeenCalled();
      const params = onZonesUpdate.mock.calls[0][0] as URLSearchParams;
      const zones = JSON.parse(params.get("securityZones")!);
      expect(zones).toHaveLength(1);
      expect(zones[0].name).toBe("Zone B");
    });
  });

  describe("Bouton de création d'événement", () => {
    it("affiche le bouton de création uniquement si des zones existent", () => {
      renderWithRouter(<EventFormStep4 {...defaultProps} />);
      
      expect(screen.queryByText("✓ Créer l'événement")).not.toBeInTheDocument();
    });

    it("inclut toutes les données du formulaire", () => {
      const props = {
        ...defaultProps,
        name: "Mon Super Événement",
        startDate: "2025-01-15",
        endDate: "2025-01-20",
        description: "Description complète",
        securityZones: [{
          name: "Zone Test",
          geometry: {
            type: "Polygon" as const,
            coordinates: [[[7.75, 48.58], [7.76, 48.58], [7.76, 48.59], [7.75, 48.59], [7.75, 48.58]]],
          },
          color: "#8A33A6"
        }]
      };
      
      const { container } = renderWithRouter(<EventFormStep4 {...props} />);
      
      const form = container.querySelector('form');
      expect(form).toBeInTheDocument();
      
      const nameInput = form?.querySelector('input[name="name"]') as HTMLInputElement;
      expect(nameInput?.value).toBe("Mon Super Événement");
      
      const startDateInput = form?.querySelector('input[name="startDate"]') as HTMLInputElement;
      expect(startDateInput?.value).toBe("2025-01-15");
      
      const endDateInput = form?.querySelector('input[name="endDate"]') as HTMLInputElement;
      expect(endDateInput?.value).toBe("2025-01-20");
      
      const descriptionInput = form?.querySelector('input[name="description"]') as HTMLInputElement;
      expect(descriptionInput?.value).toBe("Description complète");
    });

    it("affiche le bouton soumettre", () => {
      renderWithRouter(<EventFormStep4 {...defaultProps} />);
      
      const submitButton = screen.getByText(/Ajouter une géométrie/);
      expect(submitButton).toBeInTheDocument();
    });
  });
});
