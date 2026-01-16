import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { loader, clientLoader } from "~/routes/map";
import MapView from "~/routes/map";

// Mock des composants enfants
vi.mock("~/components/map/MapClient", () => ({
  MapClient: () => <div data-testid="map-client">Map Client</div>,
}));

vi.mock("~/components/map/MapControls", () => ({
  MapControls: () => <div data-testid="map-controls">Map Controls</div>,
}));

vi.mock("~/components/map/SearchBar", () => ({
  SearchBar: () => <div data-testid="search-bar">Search Bar</div>,
}));

vi.mock("~/components/map/SideMenu", () => ({
  SideMenu: () => <div data-testid="side-menu">Side Menu</div>,
}));

vi.mock("~/components/export/ExportModal", () => ({
  ExportModal: () => <div data-testid="export-modal">Export Modal</div>,
}));

vi.mock("~/components/map/ConfirmationPopup", () => ({
  ConfirmationPopup: () => <div data-testid="confirmation-popup">Confirmation</div>,
}));

vi.mock("~/components/map/PlacementIndicator", () => ({
  PlacementIndicator: () => <div data-testid="placement-indicator">Placement</div>,
}));

vi.mock("~/components/map/PlacementModeButton", () => ({
  PlacementModeButton: () => <div data-testid="placement-button">Placement Button</div>,
}));

vi.mock("~/components/map/EquipmentCreationButton", () => ({
  EquipmentCreationButton: () => <div data-testid="equipment-creation-button">Equipment Creation Button</div>,
}));

vi.mock("~/components/map/EquipmentTypeFilter", () => ({
  EquipmentTypeFilter: () => <div data-testid="type-filter">Type Filter</div>,
}));

vi.mock("~/components/shared/EventHeader", () => ({
  EventHeader: () => <div data-testid="event-header">Event Header</div>,
}));

const mockLoaderData = {
  equipmentTypes: [{ id: 1, name: "Type 1" }],
  pois: [{ id: 1, name: "POI 1" }],
  equipments: [],
  events: [{ id: 1, title: "Event 1" }],
  attentionPoints: [],
  osmFeatures: null,
};

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useLoaderData: () => mockLoaderData,
    useSearchParams: () => [new URLSearchParams(), vi.fn()],
    Outlet: () => <div data-testid="outlet">Outlet</div>,
    redirect: vi.fn((path: string) => {
      throw new Error(`Redirect to ${path}`);
    }),
  };
});

describe("map route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
    vi.stubGlobal("sessionStorage", {
      getItem: vi.fn().mockReturnValue("true"),
      setItem: vi.fn(),
    });
  });

  describe("loader", () => {
    it("should fetch all required data", async () => {
      const mockTypes = [{ id: 1, name: "Type 1" }];
      const mockPOIs = [{ id: 1, name: "POI 1" }];
      const mockEquipments = [{ id: 1, name: "Equipment 1" }];
      const mockEvents = [{ id: 1, title: "Event 1" }];
      const mockAttentionPoints = [{ id: 1, name: "Attention 1" }];

      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockTypes,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockPOIs,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockEquipments,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockEvents,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockAttentionPoints,
        });

      const result = await loader();

      expect(result.equipmentTypes).toEqual(mockTypes);
      expect(result.pois).toEqual(mockPOIs);
      expect(result.equipments).toEqual(mockEquipments);
      expect(result.events).toEqual(mockEvents);
      expect(result.attentionPoints).toEqual(mockAttentionPoints);
      expect(result.osmFeatures).toBeNull();
    });

    it("should return empty arrays on fetch failure", async () => {
      (global.fetch as any).mockResolvedValue({
        ok: false,
      });

      const result = await loader();

      expect(result.equipmentTypes).toEqual([]);
      expect(result.pois).toEqual([]);
      expect(result.equipments).toEqual([]);
      expect(result.events).toEqual([]);
      expect(result.attentionPoints).toEqual([]);
    });

    it("should fetch in parallel", async () => {
      const fetchSpy = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => [],
      });
      global.fetch = fetchSpy;

      await loader();

      expect(fetchSpy).toHaveBeenCalledTimes(5);
      expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining("/types"));
      expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining("/points"));
      expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining("/equipments"));
      expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining("/events"));
      expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining("/attention-points"));
    });

    it("should handle network errors gracefully", async () => {
      (global.fetch as any).mockRejectedValue(new Error("Network error"));

      await expect(loader()).rejects.toThrow("Network error");
    });
  });

  describe("clientLoader", () => {
    it("should redirect if not authenticated", async () => {
      const sessionStorage = {
        getItem: vi.fn().mockReturnValue(null),
      };
      vi.stubGlobal("sessionStorage", sessionStorage);

      const serverLoader = vi.fn();

      await expect(
        clientLoader({ serverLoader } as any)
      ).rejects.toThrow("Redirect to /");
    });

    it("should call serverLoader if authenticated", async () => {
      const sessionStorage = {
        getItem: vi.fn().mockReturnValue("true"),
      };
      vi.stubGlobal("sessionStorage", sessionStorage);

      const mockData = {
        equipmentTypes: [],
        pois: [],
        equipments: [],
        events: [],
        osmFeatures: null,
      };
      const serverLoader = vi.fn().mockResolvedValue(mockData);

      const result = await clientLoader({ serverLoader } as any);

      expect(serverLoader).toHaveBeenCalled();
      expect(result).toEqual(mockData);
    });

    it("should check for authenticated flag in sessionStorage", async () => {
      const sessionStorageMock = {
        getItem: vi.fn().mockReturnValue("true"),
      };
      vi.stubGlobal("sessionStorage", sessionStorageMock);

      const serverLoader = vi.fn().mockResolvedValue({});

      await clientLoader({ serverLoader } as any);

      expect(sessionStorageMock.getItem).toHaveBeenCalledWith("authenticated");
    });
  });

  describe("MapView component", () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it("should render all main components", () => {
      render(<MapView />);
      
      expect(screen.getByTestId("map-client")).toBeInTheDocument();
      expect(screen.getByTestId("map-controls")).toBeInTheDocument();
      expect(screen.getByTestId("search-bar")).toBeInTheDocument();
      expect(screen.getByTestId("side-menu")).toBeInTheDocument();
    });

    it("should render Outlet for nested routes", () => {
      render(<MapView />);
      expect(screen.getByTestId("outlet")).toBeInTheDocument();
    });

    it("should render modal components", () => {
      render(<MapView />);
      expect(screen.getByTestId("export-modal")).toBeInTheDocument();
      expect(screen.getByTestId("confirmation-popup")).toBeInTheDocument();
    });

    it("should render placement button", () => {
      render(<MapView />);
      expect(screen.getByTestId("placement-button")).toBeInTheDocument();
    });

    it("should use loader data", () => {
      render(<MapView />);
      // Le composant utilise useLoaderData et devrait fonctionner
      expect(screen.getByTestId("map-client")).toBeInTheDocument();
    });
  });
});
