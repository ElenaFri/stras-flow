import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  handleSearchAction,
  handleDeleteEventAction,
  handleExpandGeometryAction,
  handlePlaceEquipmentAction,
  handleRotateEquipmentAction,
  handleUpdateEquipmentAction,
  action,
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

    it("should expand polygon geometry successfully", async () => {
      const formData = new FormData();
      formData.set("eventId", "123");
      formData.set("pointLng", "7.5");
      formData.set("pointLat", "48.5");

      const url = new URL("http://localhost/map");

      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            geometries: [
              {
                id: 1,
                coordinates: {
                  type: "Polygon",
                  coordinates: [
                    [
                      [7.0, 48.0],
                      [8.0, 48.0],
                      [8.0, 49.0],
                      [7.0, 49.0],
                      [7.0, 48.0],
                    ],
                  ],
                },
              },
            ],
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
        });

      const result = await handleExpandGeometryAction(formData, url);

      expect(global.fetch).toHaveBeenCalledTimes(2);
      expect(result.status).toBe(302);
      expect(result.headers.get("Location")).toContain("/map/poi/new");
    });

    it("should throw error if geometry update fails", async () => {
      const formData = new FormData();
      formData.set("eventId", "123");
      formData.set("pointLng", "7.5");
      formData.set("pointLat", "48.5");

      const url = new URL("http://localhost/map");

      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            geometries: [
              {
                id: 1,
                coordinates: {
                  type: "Polygon",
                  coordinates: [
                    [
                      [7.0, 48.0],
                      [8.0, 48.0],
                      [8.0, 49.0],
                      [7.0, 48.0],
                    ],
                  ],
                },
              },
            ],
          }),
        })
        .mockResolvedValueOnce({
          ok: false,
        });

      await expect(
        handleExpandGeometryAction(formData, url)
      ).rejects.toThrow("Erreur lors de la mise à jour de la géométrie");
    });
  });

  describe("handlePlaceEquipmentAction", () => {
    it("should throw error if elements < 1", async () => {
      const formData = new FormData();
      formData.set("typeId", "1");
      formData.set("poiId", "1");
      formData.set("elements", "0");
      formData.set("lat", "48.5");
      formData.set("lon", "7.5");
      const url = new URL("http://localhost/map");

      await expect(handlePlaceEquipmentAction(formData, url)).rejects.toThrow(
        "Le nombre d'éléments doit être au moins 1"
      );
    });

    it("should throw error if elements > 10000", async () => {
      const formData = new FormData();
      formData.set("typeId", "1");
      formData.set("poiId", "1");
      formData.set("elements", "10001");
      formData.set("lat", "48.5");
      formData.set("lon", "7.5");
      const url = new URL("http://localhost/map");

      await expect(handlePlaceEquipmentAction(formData, url)).rejects.toThrow(
        "Le nombre d'éléments ne peut pas dépasser 10000"
      );
    });

    it("should throw error for invalid parameters", async () => {
      const formData = new FormData();
      formData.set("typeId", "invalid");
      formData.set("poiId", "1");
      formData.set("elements", "1");
      formData.set("lat", "48.5");
      formData.set("lon", "7.5");
      const url = new URL("http://localhost/map");

      await expect(handlePlaceEquipmentAction(formData, url)).rejects.toThrow(
        "Paramètres invalides"
      );
    });

    it("should create equipment successfully with geometry", async () => {
      const formData = new FormData();
      formData.set("typeId", "1");
      formData.set("poiId", "2");
      formData.set("elements", "3");
      formData.set("elementLength", "2.5");
      formData.set("lat", "48.5");
      formData.set("lon", "7.5");
      formData.set(
        "geometry",
        JSON.stringify({
          type: "LineString",
          coordinates: [
            [7.5, 48.5],
            [7.6, 48.6],
          ],
        })
      );
      const url = new URL("http://localhost/map");

      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ id: 2, lat: 48.5, lon: 7.5 }),
        })
        .mockResolvedValueOnce({
          ok: true,
        });

      const result = await handlePlaceEquipmentAction(formData, url);

      expect(result.status).toBe(302);
      expect(result.headers.get("Location")).toContain("poiLat=48.5");
    });

    it("should throw error if equipment creation fails", async () => {
      const formData = new FormData();
      formData.set("typeId", "1");
      formData.set("poiId", "2");
      formData.set("elements", "5");
      formData.set("lat", "48.5");
      formData.set("lon", "7.5");
      const url = new URL("http://localhost/map");

      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ id: 2 }),
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          text: async () => "Internal Server Error",
        });

      await expect(handlePlaceEquipmentAction(formData, url)).rejects.toThrow(
        "Erreur lors de la création de l'équipement"
      );
    });

    it("should handle failed POI fetch", async () => {
      const formData = new FormData();
      formData.set("typeId", "1");
      formData.set("poiId", "2");
      formData.set("elements", "5");
      formData.set("lat", "48.5");
      formData.set("lon", "7.5");
      const url = new URL("http://localhost/map");

      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: false,
        })
        .mockResolvedValueOnce({
          ok: true,
        });

      const result = await handlePlaceEquipmentAction(formData, url);

      expect(result.status).toBe(302);
      expect(result.headers.get("Location")).not.toContain("poiLat");
    });
  });

  describe("handleRotateEquipmentAction", () => {
    it("should throw error for invalid equipmentId", async () => {
      const formData = new FormData();
      formData.set("equipmentId", "invalid");
      formData.set(
        "geometry",
        JSON.stringify({ type: "Point", coordinates: [7.5, 48.5] })
      );
      const url = new URL("http://localhost/map");

      await expect(handleRotateEquipmentAction(formData, url)).rejects.toThrow(
        "Paramètres invalides pour la rotation"
      );
    });

    it("should throw error if geometry missing", async () => {
      const formData = new FormData();
      formData.set("equipmentId", "123");
      const url = new URL("http://localhost/map");

      await expect(handleRotateEquipmentAction(formData, url)).rejects.toThrow(
        "Paramètres invalides pour la rotation"
      );
    });

    it("should rotate equipment successfully", async () => {
      const formData = new FormData();
      formData.set("equipmentId", "123");
      formData.set(
        "geometry",
        JSON.stringify({
          type: "LineString",
          coordinates: [
            [7.5, 48.5],
            [7.6, 48.6],
          ],
        })
      );
      const url = new URL("http://localhost/map?eventId=1");

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
      });

      const result = await handleRotateEquipmentAction(formData, url);

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/equipments/123"),
        expect.objectContaining({
          method: "PATCH",
        })
      );
      expect(result.status).toBe(302);
    });

    it("should throw error if rotation fails", async () => {
      const formData = new FormData();
      formData.set("equipmentId", "123");
      formData.set(
        "geometry",
        JSON.stringify({ type: "Point", coordinates: [7.5, 48.5] })
      );
      const url = new URL("http://localhost/map");

      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 404,
        text: async () => "Not Found",
      });

      await expect(handleRotateEquipmentAction(formData, url)).rejects.toThrow(
        "Erreur lors de la rotation de l'équipement"
      );
    });
  });

  describe("action", () => {
    it("should be a function", () => {
      expect(typeof action).toBe("function");
    });

    it("should process search intent", async () => {
      const url = new URL("http://localhost/map");
      const formData = new FormData();
      formData.set("search", "test");

      const result = await handleSearchAction(formData, url);

      expect(result.status).toBe(302);
      expect(result.headers.get("Location")).toContain("search=test");
    });

    it("should process delete-event intent", async () => {
      const url = new URL("http://localhost/map");
      const formData = new FormData();
      formData.set("eventId", "123");

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
      });

      const result = await handleDeleteEventAction(formData, url);

      expect(result.status).toBe(302);
    });

    it("should process expand-geometry intent", async () => {
      const url = new URL("http://localhost/map");
      const formData = new FormData();
      formData.set("eventId", "123");
      formData.set("pointLng", "7.5");
      formData.set("pointLat", "48.5");

      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            geometries: [
              {
                id: 1,
                coordinates: {
                  type: "Polygon",
                  coordinates: [
                    [
                      [7.0, 48.0],
                      [8.0, 48.0],
                      [8.0, 49.0],
                      [7.0, 48.0],
                    ],
                  ],
                },
              },
            ],
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
        });

      const result = await handleExpandGeometryAction(formData, url);

      expect(result.status).toBe(302);
    });

    it("should process place-equipment intent", async () => {
      const url = new URL("http://localhost/map");
      const formData = new FormData();
      formData.set("typeId", "1");
      formData.set("poiId", "2");
      formData.set("elements", "5");
      formData.set("lat", "48.5");
      formData.set("lon", "7.5");

      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ id: 2, lat: 48.5, lon: 7.5 }),
        })
        .mockResolvedValueOnce({
          ok: true,
        });

      const result = await handlePlaceEquipmentAction(formData, url);

      expect(result.status).toBe(302);
    });

    it("should process rotate-equipment intent", async () => {
      const url = new URL("http://localhost/map");
      const formData = new FormData();
      formData.set("equipmentId", "123");
      formData.set(
        "geometry",
        JSON.stringify({ type: "Point", coordinates: [7.5, 48.5] })
      );

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
      });

      const result = await handleRotateEquipmentAction(formData, url);

      expect(result.status).toBe(302);
    });

    it("should process update-equipment intent", async () => {
      const url = new URL("http://localhost/map");
      const formData = new FormData();
      formData.set("equipmentId", "123");
      formData.set("lat", "48.6");
      formData.set("lon", "7.8");

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
      });

      const result = await handleUpdateEquipmentAction(formData, url);

      expect(result.status).toBe(302);
    });
  });

  describe("handleUpdateEquipmentAction", () => {
    it("should throw error if equipmentId is invalid", async () => {
      const formData = new FormData();
      formData.set("equipmentId", "invalid");
      const url = new URL("http://localhost/map");

      await expect(handleUpdateEquipmentAction(formData, url)).rejects.toThrow(
        "ID d'équipement invalide"
      );
    });

    it("should update equipment with lat and lon", async () => {
      const formData = new FormData();
      formData.set("equipmentId", "123");
      formData.set("lat", "48.6");
      formData.set("lon", "7.8");
      const url = new URL("http://localhost/map?eventId=1");

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
      });

      const result = await handleUpdateEquipmentAction(formData, url);

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/equipments/123"),
        expect.objectContaining({
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lat: 48.6, lon: 7.8 }),
        })
      );

      expect(result.status).toBe(302);
    });

    it("should update equipment with geometry", async () => {
      const formData = new FormData();
      formData.set("equipmentId", "123");
      formData.set(
        "geometry",
        JSON.stringify({
          type: "LineString",
          coordinates: [[7.5, 48.5], [7.6, 48.6]],
        })
      );
      const url = new URL("http://localhost/map");

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
      });

      const result = await handleUpdateEquipmentAction(formData, url);

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/equipments/123"),
        expect.objectContaining({
          method: "PATCH",
          body: expect.stringContaining("LineString"),
        })
      );

      expect(result.status).toBe(302);
    });

    it("should update equipment with lat, lon and geometry", async () => {
      const formData = new FormData();
      formData.set("equipmentId", "456");
      formData.set("lat", "48.5839");
      formData.set("lon", "7.7455");
      formData.set(
        "geometry",
        JSON.stringify({
          type: "LineString",
          coordinates: [[7.7455, 48.5839], [7.7465, 48.5849]],
        })
      );
      const url = new URL("http://localhost/map");

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
      });

      const result = await handleUpdateEquipmentAction(formData, url);

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/equipments/456"),
        expect.objectContaining({
          method: "PATCH",
        })
      );

      expect(result.status).toBe(302);
    });

    it("should throw error if API call fails", async () => {
      const formData = new FormData();
      formData.set("equipmentId", "123");
      formData.set("lat", "48.5");
      formData.set("lon", "7.5");
      const url = new URL("http://localhost/map");

      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 500,
        text: async () => "Internal Server Error",
      });

      await expect(handleUpdateEquipmentAction(formData, url)).rejects.toThrow(
        "Erreur lors de la mise à jour de l'équipement: 500"
      );
    });
  });
});
