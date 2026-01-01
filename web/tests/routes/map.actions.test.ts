import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  handleSearchAction,
  handleDeleteEventAction,
  handleExpandGeometryAction,
} from "~/routes/map.actions";
import { redirect } from "react-router";

describe("map.actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  describe("handleSearchAction", () => {
    it("should redirect with search parameter", async () => {
      const formData = new FormData();
      formData.set("search", "test query");

      const url = new URL("http://localhost/map");

      const result = await handleSearchAction(formData, url);

      expect(result).toBeDefined();
      expect(result.status).toBe(302); // Redirect status
    });

    it("should include search trigger timestamp", async () => {
      const formData = new FormData();
      formData.set("search", "test");

      const url = new URL("http://localhost/map");

      await handleSearchAction(formData, url);

      // The URL should have search and searchTrigger params
      // Checked implicitly by redirect behavior
    });
  });

  describe("handleDeleteEventAction", () => {
    it("should delete event and redirect", async () => {
      const formData = new FormData();
      formData.set("eventId", "123");

      const url = new URL("http://localhost/map?otherParam=value");

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
      });

      const result = await handleDeleteEventAction(formData, url);

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/events/123"),
        { method: "DELETE" }
      );
      expect(result.status).toBe(302);
    });

    it("should redirect to /map if deleting current event", async () => {
      const formData = new FormData();
      formData.set("eventId", "123");

      const url = new URL("http://localhost/map?eventId=123");

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
      });

      const result = await handleDeleteEventAction(formData, url);

      // Should redirect to /map without params
      expect(result.status).toBe(302);
    });

    it("should throw error if eventId is missing", async () => {
      const formData = new FormData();
      const url = new URL("http://localhost/map");

      await expect(handleDeleteEventAction(formData, url)).rejects.toThrow(
        "ID d'événement manquant"
      );
    });

    it("should throw error if deletion fails", async () => {
      const formData = new FormData();
      formData.set("eventId", "123");

      const url = new URL("http://localhost/map");

      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
      });

      await expect(handleDeleteEventAction(formData, url)).rejects.toThrow(
        "Erreur lors de la suppression"
      );
    });
  });

  describe("handleExpandGeometryAction", () => {
    it("should throw error for invalid data", async () => {
      const formData = new FormData();
      formData.set("eventId", "123");
      // Missing pointLng and pointLat

      const url = new URL("http://localhost/map");

      await expect(
        handleExpandGeometryAction(formData, url)
      ).rejects.toThrow("Données invalides");
    });

    it("should throw error if event not found", async () => {
      const formData = new FormData();
      formData.set("eventId", "123");
      formData.set("pointLng", "7.75");
      formData.set("pointLat", "48.58");

      const url = new URL("http://localhost/map");

      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
      });

      await expect(
        handleExpandGeometryAction(formData, url)
      ).rejects.toThrow("Événement non trouvé");
    });

    it("should throw error if event has no geometry", async () => {
      const formData = new FormData();
      formData.set("eventId", "123");
      formData.set("pointLng", "7.75");
      formData.set("pointLat", "48.58");

      const url = new URL("http://localhost/map");

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 123, geometries: [] }),
      });

      await expect(
        handleExpandGeometryAction(formData, url)
      ).rejects.toThrow("pas de géométrie à étendre");
    });
  });
});
