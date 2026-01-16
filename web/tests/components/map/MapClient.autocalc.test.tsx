import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { MapClient } from "~/components/map/MapClient";

// Mock Leaflet
vi.mock("leaflet", () => ({
  default: {
    map: vi.fn(() => ({
      setView: vi.fn(),
      on: vi.fn(),
      off: vi.fn(),
      eachLayer: vi.fn(),
      removeLayer: vi.fn(),
    })),
    tileLayer: vi.fn(() => ({
      addTo: vi.fn(),
    })),
    marker: vi.fn(() => ({
      addTo: vi.fn(),
      bindPopup: vi.fn(),
      on: vi.fn(),
    })),
    divIcon: vi.fn(),
    polyline: vi.fn(() => ({
      addTo: vi.fn(),
      on: vi.fn(),
    })),
  },
}));

// Mock fetch global
global.fetch = vi.fn();

const mockProps = {
  pois: [],
  equipments: [],
  frontendTypes: [],
  osmFeatures: null,
  onMapReady: vi.fn(),
  onOsmFeaturesLoad: vi.fn(),
  eventPerimeters: [],
  selectedEventId: null,
  searchParams: new URLSearchParams(),
};

// Helper pour créer un router avec MapClient
function createTestRouter(searchParams: URLSearchParams) {
  return createMemoryRouter(
    [
      {
        path: "/",
        element: <MapClient {...mockProps} searchParams={searchParams} />,
      },
    ],
    {
      initialEntries: ["/"],
    }
  );
}

describe("MapClient - Auto Calculation Integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (global.fetch as any).mockReset();
  });

  it("should render without errors when auto calc is enabled", () => {
    const searchParams = new URLSearchParams({
      mode: "equipmentPlacement",
      eqType: "1",
      eqElements: "1",
      eqLength: "2",
      eqAutoCalc: "true",
      eqSize: "2m",
      poiId: "1",
    });

    const router = createTestRouter(searchParams);
    const { container } = render(<RouterProvider router={router} />);
    
    // Vérifier que le composant se rend correctement
    expect(container).toBeInTheDocument();
    expect(screen.getByText(/Cliquez pour placer le point de départ/i)).toBeInTheDocument();
  });

  it("should render without errors when width is specified", () => {
    const searchParams = new URLSearchParams({
      mode: "equipmentPlacement",
      eqType: "1",
      eqElements: "1",
      eqLength: "2",
      eqAutoCalc: "true",
      eqSize: "2m",
      eqWidth: "4",
      poiId: "1",
    });

    const router = createTestRouter(searchParams);
    const { container } = render(<RouterProvider router={router} />);
    
    expect(container).toBeInTheDocument();
  });

  it("should render without errors for normal placement mode", () => {
    const searchParams = new URLSearchParams({
      mode: "equipmentPlacement",
      eqType: "1",
      eqElements: "10",
      eqLength: "2",
      // eqAutoCalc n'est pas défini
    });

    const router = createTestRouter(searchParams);
    const { container } = render(<RouterProvider router={router} />);
    
    expect(container).toBeInTheDocument();
  });
});
