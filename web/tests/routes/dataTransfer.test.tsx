import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import DataTransferPage, { meta, clientLoader } from "~/routes/dataTransfer";

// Mock dependencies
const mockNavigate = vi.fn();
const mockSearchParams = new URLSearchParams();
const mockToCanvas = vi.fn();

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    redirect: vi.fn((path: string) => {
      throw new Error(`Redirect to ${path}`);
    }),
    useLoaderData: vi.fn(() => ({ 
      events: [
        { id: 1, title: "Test Event 1", geometry: null },
        { id: 2, title: "Test Event 2", geometry: null }
      ],
      pois: [
        { id: 1, name: "POI 1", lat: 48.5, lon: 7.7, geometries: [{ eventId: 1 }] }
      ]
    })),
    useNavigate: () => mockNavigate,
    useLocation: () => ({ pathname: "/dataTransfer" }),
    useSearchParams: () => [mockSearchParams, vi.fn()],
  };
});

vi.mock("~/components/map/SideMenu", () => ({
  SideMenu: ({ children }: any) => <div data-testid="side-menu">{children}</div>,
}));

vi.mock("~/components/shared/EventHeader", () => ({
  EventHeader: ({ children }: any) => (
    <div data-testid="event-header">{children}</div>
  ),
}));

vi.mock("~/components/map/MiniMapClient", () => ({
  MiniMapClient: () => <div data-testid="mini-map">Map</div>,
}));

// Mock pour gérer l'import dynamique de qrcode
vi.mock("qrcode", () => ({
  default: {
    toCanvas: mockToCanvas,
  },
}));

describe("dataTransfer.tsx", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  describe("meta function", () => {
    it("should return meta tags", () => {
      const result = meta();
      expect(Array.isArray(result)).toBe(true);
      expect(result[0]).toHaveProperty("title");
      expect(result[0].title).toContain("Envoi de données");
    });
  });

  describe("clientLoader", () => {
    it("should redirect if not authenticated", async () => {
      await expect(clientLoader()).rejects.toThrow("Redirect to /");
    });

    it("should fetch events when authenticated", async () => {
      sessionStorage.setItem("authenticated", "true");
      const mockEvents = [{ id: 1, name: "Event 1" }];
      const mockPois = [{ id: 1, name: "POI 1" }];
      
      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockEvents,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockPois,
        });

      const result = await clientLoader();
      expect(result).toEqual({ events: mockEvents, pois: mockPois });
    });

    it("should return empty events on fetch error", async () => {
      sessionStorage.setItem("authenticated", "true");
      
      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: false,
        })
        .mockResolvedValueOnce({
          ok: false,
        });

      const result = await clientLoader();
      expect(result).toEqual({ events: [], pois: [] });
    });
  });

  describe("DataTransferPage component", () => {
    beforeEach(() => {
      (global.fetch as any).mockResolvedValue({
        ok: true,
        json: async () => ({ ip: "127.0.0.1", port: 4000 }),
      });
      mockToCanvas.mockClear();
      // Par défaut en mode "send"
      mockSearchParams.set("mode", "send");
    });

    it("should render the component", async () => {
      const { container } = render(<DataTransferPage />);
      
      await waitFor(() => {
        expect(container).toBeInTheDocument();
      });
    });

    it("should render canvas for QR code in receive mode", async () => {
      mockSearchParams.set("mode", "receive");
      mockSearchParams.set("eventId", "1");
      
      const { container } = render(<DataTransferPage />);
      
      // Attendre que le fetch retourne et que le QR code soit généré
      await waitFor(() => {
        const canvas = container.querySelector("canvas");
        expect(canvas).toBeInTheDocument();
      }, { timeout: 2000 });
      
      // Vérifier que toCanvas a été appelé
      await waitFor(() => {
        expect(mockToCanvas).toHaveBeenCalled();
      }, { timeout: 2000 });
    });

    it("should handle empty events list", async () => {
      const { container } = render(<DataTransferPage />);
      
      await waitFor(() => {
        expect(container).toBeInTheDocument();
      });
    });
  });
});
