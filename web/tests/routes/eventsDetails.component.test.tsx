import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import EventDetailsPage, { meta, clientLoader } from "~/routes/eventsDetails.$eventId";

const mockLoaderData = {
  event: {
    id: 1,
    title: "Test Event",
    startDate: "2024-01-15",
    endDate: "2024-12-31",
    teams: [
      {
        id: 1,
        number: 1,
        name: "Team Alpha",
        users: [
          { id: 1, firstName: "John", lastName: "Doe" },
          { id: 2, firstName: "Jane", lastName: "Smith" },
        ],
      },
    ],
    geometries: [
      {
        id: 1,
        points: [
          { id: 1, name: "POI 1", lat: 48.5, lon: 7.5 },
          { id: 2, name: "POI 2", lat: 48.6, lon: 7.6 },
        ],
      },
    ],
  },
  pois: [
    { id: 1, name: "POI 1", lat: 48.5, lon: 7.5 },
    { id: 2, name: "POI 2", lat: 48.6, lon: 7.6 },
  ],
  equipments: [
    { id: 1, poiId: 1, name: "Equipment 1", type: { id: 1, name: "Barrière" }, elements: 5 },
    { id: 2, poiId: 1, name: "Equipment 2", type: { id: 2, name: "Rubalise" }, elements: 3 },
  ],
};

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    Link: ({ children, to }: any) => <a href={to}>{children}</a>,
    redirect: vi.fn((path: string) => {
      throw new Error(`Redirect to ${path}`);
    }),
  };
});

vi.mock("~/components/map/SideMenu", () => ({
  SideMenu: ({ onExpandedChange }: any) => (
    <div data-testid="side-menu">Side Menu</div>
  ),
}));

describe("eventsDetails.$eventId", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(window, "sessionStorage", {
      value: {
        getItem: vi.fn(() => "true"),
        setItem: vi.fn(),
      },
      writable: true,
    });
  });

  describe("meta", () => {
    it("should return event title in meta", () => {
      const result = meta({
        data: { event: { title: "Test Event" } },
      } as any);
      expect(result[0].title).toBe("Test Event - Stras' Flow");
    });

    it("should return default title when no event", () => {
      const result = meta({ data: {} } as any);
      expect(result[0].title).toBe("Événement - Stras' Flow");
    });
  });

  describe("clientLoader", () => {
    it("should redirect if not authenticated", async () => {
      (window.sessionStorage.getItem as any).mockReturnValue(null);

      await expect(
        clientLoader({ serverLoader: async () => ({}) } as any)
      ).rejects.toThrow("Redirect to /");
    });

    it("should call serverLoader if authenticated", async () => {
      const serverLoader = vi.fn(async () => mockLoaderData);

      const result = await clientLoader({ serverLoader } as any);

      expect(serverLoader).toHaveBeenCalled();
      expect(result).toEqual(mockLoaderData);
    });
  });

  describe("EventDetailsPage component", () => {
    it("should render event title", () => {
      render(<EventDetailsPage loaderData={mockLoaderData} />);
      expect(screen.getByText("Test Event")).toBeInTheDocument();
    });

    it("should render SideMenu", () => {
      render(<EventDetailsPage loaderData={mockLoaderData} />);
      expect(screen.getByTestId("side-menu")).toBeInTheDocument();
    });

    it("should render team name", () => {
      render(<EventDetailsPage loaderData={mockLoaderData} />);
      expect(screen.getByText(/Team Alpha/)).toBeInTheDocument();
    });

    it("should render team number", () => {
      render(<EventDetailsPage loaderData={mockLoaderData} />);
      expect(screen.getByText(/Équipe 1/)).toBeInTheDocument();
    });

    it("should render team members count", () => {
      render(<EventDetailsPage loaderData={mockLoaderData} />);
      expect(screen.getByText(/2 agents/)).toBeInTheDocument();
    });

    it("should render team members names", () => {
      render(<EventDetailsPage loaderData={mockLoaderData} />);
      expect(screen.getByText(/John Doe/)).toBeInTheDocument();
      expect(screen.getByText(/Jane Smith/)).toBeInTheDocument();
    });

    it("should render back to map link", () => {
      render(<EventDetailsPage loaderData={mockLoaderData} />);
      const link = screen.getByText("Retour à la carte");
      expect(link).toHaveAttribute("href", "/map?eventId=1");
    });

    it("should handle event without teams", () => {
      const dataWithoutTeams = {
        ...mockLoaderData,
        event: { ...mockLoaderData.event, teams: [] },
      };
      render(<EventDetailsPage loaderData={dataWithoutTeams} />);
      expect(screen.getByText("Test Event")).toBeInTheDocument();
      expect(screen.queryByText(/Équipes assignées/)).not.toBeInTheDocument();
    });

    it("should handle event without equipments", () => {
      const dataWithoutEquipments = {
        ...mockLoaderData,
        equipments: [],
      };
      render(<EventDetailsPage loaderData={dataWithoutEquipments} />);
      expect(screen.getByText("Test Event")).toBeInTheDocument();
    });

    it("should render event date", () => {
      render(<EventDetailsPage loaderData={mockLoaderData} />);
      expect(screen.getByText(/Date :/)).toBeInTheDocument();
    });

    it("should handle team without members", () => {
      const dataWithEmptyTeam = {
        ...mockLoaderData,
        event: {
          ...mockLoaderData.event,
          teams: [{ id: 1, number: 1, name: "Empty Team", users: [] }],
        },
      };
      render(<EventDetailsPage loaderData={dataWithEmptyTeam} />);
      expect(screen.getByText("Aucun membre assigné")).toBeInTheDocument();
    });
  });
});
