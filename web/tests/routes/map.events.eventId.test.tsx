import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { clientLoader } from "~/routes/map.events.$eventId";

// Mock dependencies
vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useLoaderData: vi.fn(() => ({
      event: {
        id: 1,
        title: "Test Event",
        startDate: "2024-01-01",
        endDate: "2024-01-02",
        geometries: [],
      },
    })),
    useNavigate: vi.fn(() => vi.fn()),
    redirect: vi.fn((path: string) => {
      throw new Error(`Redirect to ${path}`);
    }),
  };
});

describe("map.events.$eventId.tsx", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  describe("clientLoader", () => {
    it("should fetch event by id", async () => {
      const mockEvent = {
        id: 1,
        title: "Test Event",
        startDate: "2024-01-01",
        endDate: "2024-01-02",
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvent,
      });

      const params = { eventId: "1" };
      const result = await clientLoader({ params } as any);

      expect(result).toEqual({ event: mockEvent });
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/events/1")
      );
    });

    it("should redirect if eventId is missing", async () => {
      const params = { eventId: undefined };
      await expect(clientLoader({ params } as any)).rejects.toThrow(
        "Redirect to /map"
      );
    });

    it("should redirect if eventId is not a number", async () => {
      const params = { eventId: "invalid" };
      await expect(clientLoader({ params } as any)).rejects.toThrow(
        "Redirect to /map"
      );
    });

    it("should redirect if fetch fails", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
      });

      const params = { eventId: "1" };
      await expect(clientLoader({ params } as any)).rejects.toThrow(
        "Redirect to /map"
      );
    });

    it("should handle event with geometries", async () => {
      const mockEvent = {
        id: 1,
        title: "Event",
        startDate: "2024-01-01",
        endDate: "2024-01-02",
        geometries: [
          {
            id: 1,
            type: "security",
            data: {},
            points: [{ id: 1, name: "POI 1" }],
          },
        ],
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvent,
      });

      const params = { eventId: "1" };
      const result = await clientLoader({ params } as any);

      expect(result.event.geometries).toBeDefined();
      expect(result.event.geometries?.length).toBe(1);
    });
  });
});
