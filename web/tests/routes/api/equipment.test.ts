import { describe, it, expect, vi, beforeEach } from "vitest";
import { action } from "~/routes/api/equipment";

describe("Equipment API Route", () => {
  beforeEach(() => {
    // Reset fetch mock before each test
    vi.resetAllMocks();
  });

  describe("POST /api/equipment", () => {
    it("should successfully save equipment", async () => {
      const mockEquipment = {
        typeId: 1,
        typeName: "Barrière",
        elements: 5,
        elementLength: 10,
        lat: 48.5734,
        lon: 7.7521,
        poiId: 1,
      };

      const mockResponse = {
        id: 1,
        ...mockEquipment,
      };

      // Mock successful API response
      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const request = new Request("http://localhost/api/equipment", {
        method: "POST",
        body: JSON.stringify(mockEquipment),
        headers: {
          "Content-Type": "application/json",
        },
      });

      const response = await action({ request, params: {}, context: {} });
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.data).toEqual(mockResponse);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/equipments"),
        expect.objectContaining({
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        }),
      );
    });

    it("should handle equipment without elementLength", async () => {
      const mockEquipment = {
        typeId: 2,
        typeName: "Signalisation",
        elements: 3,
        lat: 48.5834,
        lon: 7.7621,
      };

      const mockResponse = {
        id: 2,
        ...mockEquipment,
        elementLength: null,
      };

      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const request = new Request("http://localhost/api/equipment", {
        method: "POST",
        body: JSON.stringify(mockEquipment),
      });

      const response = await action({ request, params: {}, context: {} });
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.data.elementLength).toBeNull();
    });

    it("should handle API error response", async () => {
      const mockEquipment = {
        typeId: 1,
        typeName: "Barrière",
        elements: 5,
        lat: 48.5734,
        lon: 7.7521,
      };

      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: "Invalid equipment data" }),
      } as Response);

      const request = new Request("http://localhost/api/equipment", {
        method: "POST",
        body: JSON.stringify(mockEquipment),
      });

      const response = await action({ request, params: {}, context: {} });
      const data = await response.json();

      expect(data.success).toBe(false);
      expect(data.error).toContain("Invalid equipment data");
      expect(response.status).toBe(500);
    });

    it("should handle network errors", async () => {
      const mockEquipment = {
        typeId: 1,
        typeName: "Barrière",
        elements: 5,
        lat: 48.5734,
        lon: 7.7521,
      };

      global.fetch = vi
        .fn()
        .mockRejectedValueOnce(new Error("Network error"));

      const request = new Request("http://localhost/api/equipment", {
        method: "POST",
        body: JSON.stringify(mockEquipment),
      });

      const response = await action({ request, params: {}, context: {} });
      const data = await response.json();

      expect(data.success).toBe(false);
      expect(data.error).toContain("Network error");
      expect(response.status).toBe(500);
    });

    it("should handle equipment with poiId", async () => {
      const mockEquipment = {
        typeId: 1,
        typeName: "Barrière",
        elements: 5,
        lat: 48.5734,
        lon: 7.7521,
        poiId: 42,
      };

      const mockResponse = {
        id: 1,
        ...mockEquipment,
        elementLength: null,
      };

      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const request = new Request("http://localhost/api/equipment", {
        method: "POST",
        body: JSON.stringify(mockEquipment),
      });

      const response = await action({ request, params: {}, context: {} });
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.data.poiId).toBe(42);
    });
  });

  describe("GET /api/equipment", () => {
    it("should successfully fetch equipments", async () => {
      const mockEquipments = [
        {
          id: 1,
          typeId: 1,
          typeName: "Barrière",
          elements: 5,
          lat: 48.5734,
          lon: 7.7521,
        },
        {
          id: 2,
          typeId: 2,
          typeName: "Signalisation",
          elements: 3,
          lat: 48.5834,
          lon: 7.7621,
        },
      ];

      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => mockEquipments,
      } as Response);

      const request = new Request("http://localhost/api/equipment", {
        method: "GET",
      });

      const response = await action({ request, params: {}, context: {} });
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.data).toEqual(mockEquipments);
      expect(data.data).toHaveLength(2);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/equipments"),
      );
    });

    it("should handle empty equipments list", async () => {
      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      } as Response);

      const request = new Request("http://localhost/api/equipment", {
        method: "GET",
      });

      const response = await action({ request, params: {}, context: {} });
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(data.data).toEqual([]);
    });

    it("should handle fetch error", async () => {
      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: false,
      } as Response);

      const request = new Request("http://localhost/api/equipment", {
        method: "GET",
      });

      const response = await action({ request, params: {}, context: {} });
      const data = await response.json();

      expect(data.success).toBe(false);
      expect(data.error).toBeTruthy();
      expect(response.status).toBe(500);
    });

    it("should handle network error on GET", async () => {
      global.fetch = vi
        .fn()
        .mockRejectedValueOnce(new Error("Connection timeout"));

      const request = new Request("http://localhost/api/equipment", {
        method: "GET",
      });

      const response = await action({ request, params: {}, context: {} });
      const data = await response.json();

      expect(data.success).toBe(false);
      expect(data.error).toContain("Connection timeout");
      expect(response.status).toBe(500);
    });
  });

  describe("Unsupported HTTP methods", () => {
    it("should return 405 for PUT request", async () => {
      const request = new Request("http://localhost/api/equipment", {
        method: "PUT",
      });

      const response = await action({ request, params: {}, context: {} });
      const data = await response.json();

      expect(response.status).toBe(405);
      expect(data.error).toBe("Méthode non supportée");
    });

    it("should return 405 for DELETE request", async () => {
      const request = new Request("http://localhost/api/equipment", {
        method: "DELETE",
      });

      const response = await action({ request, params: {}, context: {} });
      const data = await response.json();

      expect(response.status).toBe(405);
      expect(data.error).toBe("Méthode non supportée");
    });

    it("should return 405 for PATCH request", async () => {
      const request = new Request("http://localhost/api/equipment", {
        method: "PATCH",
      });

      const response = await action({ request, params: {}, context: {} });
      const data = await response.json();

      expect(response.status).toBe(405);
      expect(data.error).toBe("Méthode non supportée");
    });
  });
});
