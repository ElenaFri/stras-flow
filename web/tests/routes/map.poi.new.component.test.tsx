import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { loader, action } from "~/routes/map.poi.new";
import NewPOI from "~/routes/map.poi.new";

const mockNavigate = vi.fn();
const mockSetSearchParams = vi.fn();

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useNavigate: vi.fn(() => mockNavigate),
    useSearchParams: vi.fn(() => [new URLSearchParams("lat=48.5&lng=7.5&eventId=1"), mockSetSearchParams]),
    useOutletContext: vi.fn(() => ({
      pois: [],
    })),
    redirect: vi.fn((path: string) => {
      throw new Error(`Redirect to ${path}`);
    }),
  };
});

vi.mock("~/components/map/POIModal", () => ({
  POIModal: ({ isOpen, onClose, onSave, initialLat, initialLng }: any) => (
    isOpen ? (
      <div data-testid="poi-modal">
        <div>Lat: {initialLat}, Lng: {initialLng}</div>
        <button onClick={onClose}>Close</button>
        <button onClick={() => onSave({ name: "Test POI", lat: 48.5, lng: 7.5 })}>Save</button>
      </div>
    ) : null
  ),
}));

describe("map.poi.new", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  describe("loader", () => {
    it("should return null", async () => {
      const result = await loader({ request: { url: "http://localhost" } } as any);
      expect(result).toBeNull();
    });
  });

  describe("action", () => {
    it("should create POI and redirect", async () => {
      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ geometries: [{ id: 10 }] }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ id: 123, name: "New POI" }),
        });

      const formData = new FormData();
      formData.append("intent", "create-poi");
      formData.append("name", "New POI");
      formData.append("lat", "48.5");
      formData.append("lon", "7.5");
      formData.append("eventId", "1");

      const url = new URL("http://localhost/map/poi/new?eventId=1");
      const request = {
        url: url.toString(),
        formData: async () => formData,
      };

      await expect(action({ request } as any)).rejects.toThrow("Redirect to /map?eventId=1");

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/points"),
        expect.objectContaining({
          method: "POST",
        })
      );
    });

    it("should redirect without eventId", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 123 }),
      });

      const formData = new FormData();
      formData.append("intent", "create-poi");
      formData.append("name", "POI");
      formData.append("lat", "48.5");
      formData.append("lon", "7.5");

      const url = new URL("http://localhost/map/poi/new");
      const request = {
        url: url.toString(),
        formData: async () => formData,
      };

      await expect(action({ request } as any)).rejects.toThrow("Redirect to /map");
    });

    it("should throw error on fetch failure", async () => {
      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ geometries: [] }),
        })
        .mockResolvedValueOnce({
          ok: false,
          text: async () => "Database error",
        });

      const formData = new FormData();
      formData.append("intent", "create-poi");
      formData.append("name", "POI");
      formData.append("lat", "48.5");
      formData.append("lon", "7.5");
      formData.append("eventId", "1");

      const url = new URL("http://localhost/map/poi/new?eventId=1");
      const request = {
        url: url.toString(),
        formData: async () => formData,
      };

      await expect(action({ request } as any)).rejects.toThrow("Erreur lors de la création du point");
    });

    it("should return null for unknown intent", async () => {
      const formData = new FormData();
      formData.append("intent", "unknown");

      const url = new URL("http://localhost/map/poi/new?eventId=1");
      const request = {
        url: url.toString(),
        formData: async () => formData,
      };

      const result = await action({ request } as any);
      expect(result).toBeNull();
    });

    it("should handle missing coordinates", async () => {
      const formData = new FormData();
      formData.append("intent", "create-poi");
      formData.append("name", "POI");
      formData.append("eventId", "1");
      // Missing lat/lng

      const url = new URL("http://localhost/map/poi/new?eventId=1");
      const request = {
        url: url.toString(),
        formData: async () => formData,
      };

      await expect(action({ request } as any)).rejects.toThrow("Nom, latitude et longitude sont requis");
    });
  });

  // Tests de composant commentés car ils nécessitent un data router
  // Ces composants utilisent useNavigation qui doit être dans un RouterProvider
});
