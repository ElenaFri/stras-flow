import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createEquipment } from "~/components/map/services/equipmentService";

describe("equipmentService", () => {
  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("createEquipment", () => {
    it("sends POST request to correct endpoint", async () => {
      const mockEquipment = {
        id: 123,
        typeId: 1,
        poiId: 456,
        elements: 5,
        elementLength: 10,
        lat: 48.5734,
        lon: 7.7521,
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEquipment,
      });

      const params = {
        typeId: 1,
        poiId: 456,
        elements: 5,
        elementLength: 10,
        lat: 48.5734,
        lon: 7.7521,
      };

      await createEquipment(params);

      expect(global.fetch).toHaveBeenCalledWith(
        "http://localhost:4000/api/equipments",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(params),
        },
      );
    });

    it("returns equipment data on success", async () => {
      const mockEquipment = {
        id: 123,
        typeId: 1,
        poiId: 456,
        elements: 5,
        elementLength: 10,
        lat: 48.5734,
        lon: 7.7521,
        createdAt: "2024-01-01T00:00:00.000Z",
        updatedAt: "2024-01-01T00:00:00.000Z",
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEquipment,
      });

      const result = await createEquipment({
        typeId: 1,
        poiId: 456,
        elements: 5,
        elementLength: 10,
        lat: 48.5734,
        lon: 7.7521,
      });

      expect(result).toEqual(mockEquipment);
    });

    it("throws error when API returns non-ok status", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 400,
        text: async () => "Invalid parameters",
      });

      await expect(
        createEquipment({
          typeId: 1,
          poiId: 456,
          elements: 5,
          elementLength: 10,
          lat: 48.5734,
          lon: 7.7521,
        }),
      ).rejects.toThrow("Erreur API: 400 - Invalid parameters");
    });

    it("throws error when API returns 404", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 404,
        text: async () => "Not found",
      });

      await expect(
        createEquipment({
          typeId: 999,
          poiId: 456,
          elements: 5,
          elementLength: 10,
          lat: 48.5734,
          lon: 7.7521,
        }),
      ).rejects.toThrow("Erreur API: 404 - Not found");
    });

    it("throws error when API returns 500", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 500,
        text: async () => "Server error",
      });

      await expect(
        createEquipment({
          typeId: 1,
          poiId: 456,
          elements: 5,
          elementLength: 10,
          lat: 48.5734,
          lon: 7.7521,
        }),
      ).rejects.toThrow("Erreur API: 500 - Server error");
    });

    it("handles null elementLength", async () => {
      const mockEquipment = {
        id: 123,
        typeId: 1,
        poiId: 456,
        elements: 5,
        elementLength: null,
        lat: 48.5734,
        lon: 7.7521,
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEquipment,
      });

      const result = await createEquipment({
        typeId: 1,
        poiId: 456,
        elements: 5,
        elementLength: null,
        lat: 48.5734,
        lon: 7.7521,
      });

      expect(result.elementLength).toBeNull();
    });

    it("handles GPS coordinates with different precision", async () => {
      const mockEquipment = {
        id: 123,
        typeId: 1,
        poiId: 456,
        elements: 1,
        elementLength: null,
        lat: 48.573412345,
        lon: 7.752156789,
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEquipment,
      });

      const result = await createEquipment({
        typeId: 1,
        poiId: 456,
        elements: 1,
        elementLength: null,
        lat: 48.573412345,
        lon: 7.752156789,
      });

      expect(result.lat).toBe(48.573412345);
      expect(result.lon).toBe(7.752156789);
    });

    it("sends correct Content-Type header", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({}),
      });

      await createEquipment({
        typeId: 1,
        poiId: 456,
        elements: 5,
        elementLength: 10,
        lat: 48.5734,
        lon: 7.7521,
      });

      const call = (global.fetch as any).mock.calls[0];
      expect(call[1].headers["Content-Type"]).toBe("application/json");
    });

    it("serializes parameters correctly in request body", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({}),
      });

      const params = {
        typeId: 42,
        poiId: 789,
        elements: 15,
        elementLength: 25.5,
        lat: 48.123456,
        lon: 7.654321,
      };

      await createEquipment(params);

      const call = (global.fetch as any).mock.calls[0];
      expect(call[1].body).toBe(JSON.stringify(params));
    });

    it("handles zero elements", async () => {
      const mockEquipment = {
        id: 123,
        typeId: 1,
        poiId: 456,
        elements: 0,
        elementLength: null,
        lat: 48.5734,
        lon: 7.7521,
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEquipment,
      });

      const result = await createEquipment({
        typeId: 1,
        poiId: 456,
        elements: 0,
        elementLength: null,
        lat: 48.5734,
        lon: 7.7521,
      });

      expect(result.elements).toBe(0);
    });

    it("handles large number of elements", async () => {
      const mockEquipment = {
        id: 123,
        typeId: 1,
        poiId: 456,
        elements: 9999,
        elementLength: 50,
        lat: 48.5734,
        lon: 7.7521,
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEquipment,
      });

      const result = await createEquipment({
        typeId: 1,
        poiId: 456,
        elements: 9999,
        elementLength: 50,
        lat: 48.5734,
        lon: 7.7521,
      });

      expect(result.elements).toBe(9999);
    });

    it("handles network error", async () => {
      (global.fetch as any).mockRejectedValueOnce(
        new Error("Network error"),
      );

      await expect(
        createEquipment({
          typeId: 1,
          poiId: 456,
          elements: 5,
          elementLength: 10,
          lat: 48.5734,
          lon: 7.7521,
        }),
      ).rejects.toThrow("Network error");
    });

    it("handles JSON parse error in success response", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => {
          throw new Error("Invalid JSON");
        },
      });

      await expect(
        createEquipment({
          typeId: 1,
          poiId: 456,
          elements: 5,
          elementLength: 10,
          lat: 48.5734,
          lon: 7.7521,
        }),
      ).rejects.toThrow("Invalid JSON");
    });

    it("handles empty error message", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 400,
        text: async () => "",
      });

      await expect(
        createEquipment({
          typeId: 1,
          poiId: 456,
          elements: 5,
          elementLength: 10,
          lat: 48.5734,
          lon: 7.7521,
        }),
      ).rejects.toThrow("Erreur API: 400 - ");
    });

    it("uses correct HTTP method", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({}),
      });

      await createEquipment({
        typeId: 1,
        poiId: 456,
        elements: 5,
        elementLength: 10,
        lat: 48.5734,
        lon: 7.7521,
      });

      const call = (global.fetch as any).mock.calls[0];
      expect(call[1].method).toBe("POST");
    });
  });
});
