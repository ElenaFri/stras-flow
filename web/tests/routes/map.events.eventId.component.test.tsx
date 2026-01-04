import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { clientLoader } from "~/routes/map.events.$eventId";
import EventDetails from "~/routes/map.events.$eventId";

const mockNavigate = vi.fn();
const mockUseLoaderData = vi.fn();

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    redirect: vi.fn((path: string) => {
      throw new Error(`Redirect to ${path}`);
    }),
    useLoaderData: () => mockUseLoaderData(),
    useNavigate: () => mockNavigate,
  };
});

describe("map.events.$eventId", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  describe("clientLoader", () => {
    it("should fetch event data successfully", async () => {
      const mockEvent = {
        id: 1,
        title: "Test Event",
        description: "Event description",
        startDate: "2024-01-01",
        endDate: "2024-12-31",
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvent,
      });

      const result = await clientLoader({ params: { eventId: "1" } } as any);

      expect(result.event).toEqual(mockEvent);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/events/1")
      );
    });

    it("should redirect if eventId is missing", async () => {
      await expect(
        clientLoader({ params: {} } as any)
      ).rejects.toThrow("Redirect to /map");
    });

    it("should redirect if eventId is not a number", async () => {
      await expect(
        clientLoader({ params: { eventId: "abc" } } as any)
      ).rejects.toThrow("Redirect to /map");
    });

    it("should redirect if fetch fails", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 404,
      });

      await expect(
        clientLoader({ params: { eventId: "1" } } as any)
      ).rejects.toThrow("Redirect to /map");
    });

    it("should redirect on network error", async () => {
      (global.fetch as any).mockRejectedValueOnce(new Error("Network error"));

      await expect(
        clientLoader({ params: { eventId: "1" } } as any)
      ).rejects.toThrow();
    });
  });

  describe("EventDetails component", () => {
    beforeEach(() => {
      mockUseLoaderData.mockReturnValue({
        event: {
          id: 1,
          title: "Test Event",
          description: "Test description",
          startDate: "2024-01-15",
          endDate: "2024-12-31",
          geometries: [
            {
              id: 1,
              type: "zone",
              data: {},
              points: [
                { id: 1, name: "POI 1" },
                { id: 2, name: "POI 2" },
              ],
            },
            {
              id: 2,
              type: "zone",
              data: {},
              points: [{ id: 3, name: "POI 3" }],
            },
          ],
        },
      });
    });

    it("should render event title", () => {
      render(<EventDetails />);
      expect(screen.getByText("Test Event")).toBeInTheDocument();
    });

    it("should render event description", () => {
      render(<EventDetails />);
      expect(screen.getByText("Test description")).toBeInTheDocument();
    });

    it("should render start date", () => {
      render(<EventDetails />);
      expect(screen.getByText(/janv/)).toBeInTheDocument();
    });

    it("should calculate and display POI count", () => {
      render(<EventDetails />);
      expect(screen.getByText("3")).toBeInTheDocument();
      expect(screen.getByText("Points d'intérêt")).toBeInTheDocument();
    });

    it("should calculate and display geometry count", () => {
      render(<EventDetails />);
      expect(screen.getByText("2")).toBeInTheDocument();
      expect(screen.getByText("Zones")).toBeInTheDocument();
    });

    it("should navigate back to map with eventId on button click", () => {
      render(<EventDetails />);
      const backButton = screen.getByTitle("Retour à la carte");
      fireEvent.click(backButton);
      expect(mockNavigate).toHaveBeenCalledWith("/map?eventId=1");
    });

    it("should render without description", () => {
      mockUseLoaderData.mockReturnValue({
        event: {
          id: 1,
          title: "Event without description",
          startDate: "2024-01-01",
        },
      });
      render(<EventDetails />);
      expect(screen.queryByText("Description")).not.toBeInTheDocument();
    });

    it("should handle event without geometries", () => {
      mockUseLoaderData.mockReturnValue({
        event: {
          id: 1,
          title: "Event without geometries",
          startDate: "2024-01-01",
        },
      });
      render(<EventDetails />);
      const zeroElements = screen.getAllByText("0");
      expect(zeroElements.length).toBeGreaterThanOrEqual(1);
    });

    it("should use singular form for 1 POI", () => {
      mockUseLoaderData.mockReturnValue({
        event: {
          id: 1,
          title: "Event",
          startDate: "2024-01-01",
          geometries: [
            {
              id: 1,
              type: "zone",
              data: {},
              points: [{ id: 1, name: "POI 1" }],
            },
          ],
        },
      });
      render(<EventDetails />);
      expect(screen.getByText("Point d'intérêt")).toBeInTheDocument();
    });
  });
});
