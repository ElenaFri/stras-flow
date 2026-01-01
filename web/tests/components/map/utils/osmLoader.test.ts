import { describe, it, expect, vi, beforeEach } from "vitest";
import { loadOSMData } from "~/components/map/utils/osmLoader";

describe("osmLoader utilities", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  describe("loadOSMData", () => {
    it("should fetch OSM data", async () => {
      const mockOSMXML = `<?xml version="1.0"?>
        <osm>
          <node id="1" lat="48.58" lon="7.75">
            <tag k="name" v="Place Kléber"/>
          </node>
        </osm>`;

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        text: async () => mockOSMXML,
      });

      const result = await loadOSMData();

      expect(global.fetch).toHaveBeenCalledWith("/map.osm");
      expect(result).toHaveProperty("type", "FeatureCollection");
      expect(result).toHaveProperty("features");
      expect(Array.isArray(result.features)).toBe(true);
    });

    it("should handle fetch error", async () => {
      (global.fetch as any).mockRejectedValueOnce(new Error("Network error"));

      await expect(loadOSMData()).rejects.toThrow();
    });

    it("should parse nodes with name tag", async () => {
      const mockOSMXML = `<?xml version="1.0"?>
        <osm>
          <node id="1" lat="48.58" lon="7.75">
            <tag k="name" v="Test Location"/>
            <tag k="amenity" v="restaurant"/>
          </node>
        </osm>`;

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        text: async () => mockOSMXML,
      });

      const result = await loadOSMData();

      expect(result.features.length).toBeGreaterThan(0);
      expect(result.features[0].geometry.type).toBe("Point");
      expect(result.features[0].properties.name).toBe("Test Location");
    });

    it("should parse nodes with address tags", async () => {
      const mockOSMXML = `<?xml version="1.0"?>
        <osm>
          <node id="2" lat="48.58" lon="7.75">
            <tag k="addr:housenumber" v="12"/>
            <tag k="addr:street" v="Rue de la Paix"/>
          </node>
        </osm>`;

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        text: async () => mockOSMXML,
      });

      const result = await loadOSMData();

      expect(result.features.length).toBeGreaterThan(0);
    });

    it("should handle empty OSM data", async () => {
      const mockOSMXML = `<?xml version="1.0"?><osm></osm>`;

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        text: async () => mockOSMXML,
      });

      const result = await loadOSMData();

      expect(result.features).toEqual([]);
    });

    it("should handle multiple nodes", async () => {
      const mockOSMXML = `<?xml version="1.0"?>
        <osm>
          <node id="1" lat="48.58" lon="7.75">
            <tag k="name" v="Location 1"/>
          </node>
          <node id="2" lat="48.59" lon="7.76">
            <tag k="name" v="Location 2"/>
          </node>
        </osm>`;

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        text: async () => mockOSMXML,
      });

      const result = await loadOSMData();

      expect(result.features.length).toBe(2);
    });
  });
});
