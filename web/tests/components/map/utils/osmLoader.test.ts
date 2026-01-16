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

    it("should parse ways with name tag and nodes", async () => {
      const mockOSMXML = `<?xml version="1.0"?>
        <osm>
          <node id="1" lat="48.58" lon="7.75"/>
          <node id="2" lat="48.59" lon="7.76"/>
          <way id="100">
            <nd ref="1"/>
            <nd ref="2"/>
            <tag k="name" v="Rue Test"/>
            <tag k="highway" v="residential"/>
          </way>
        </osm>`;

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        text: async () => mockOSMXML,
      });

      const result = await loadOSMData();

      const wayFeature = result.features.find(f => f.geometry.type === "LineString");
      expect(wayFeature).toBeDefined();
      expect(wayFeature?.properties.name).toBe("Rue Test");
      expect(wayFeature?.properties.highway).toBe("residential");
      expect((wayFeature?.geometry.coordinates as [number, number][]).length).toBe(2);
    });

    it("should skip ways without name tag", async () => {
      const mockOSMXML = `<?xml version="1.0"?>
        <osm>
          <node id="1" lat="48.58" lon="7.75"/>
          <node id="2" lat="48.59" lon="7.76"/>
          <way id="100">
            <nd ref="1"/>
            <nd ref="2"/>
            <tag k="highway" v="residential"/>
          </way>
        </osm>`;

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        text: async () => mockOSMXML,
      });

      const result = await loadOSMData();

      const wayFeatures = result.features.filter(f => f.geometry.type === "LineString");
      expect(wayFeatures.length).toBe(0);
    });

    it("should handle ways with missing node references", async () => {
      const mockOSMXML = `<?xml version="1.0"?>
        <osm>
          <node id="1" lat="48.58" lon="7.75"/>
          <way id="100">
            <nd ref="1"/>
            <nd ref="999"/>
            <tag k="name" v="Incomplete Way"/>
          </way>
        </osm>`;

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        text: async () => mockOSMXML,
      });

      const result = await loadOSMData();

      const wayFeature = result.features.find(f => f.geometry.type === "LineString");
      if (wayFeature) {
        expect((wayFeature.geometry.coordinates as [number, number][]).length).toBe(1);
      }
    });

    it("should extract all tags from nodes", async () => {
      const mockOSMXML = `<?xml version="1.0"?>
        <osm>
          <node id="1" lat="48.58" lon="7.75">
            <tag k="name" v="Restaurant Test"/>
            <tag k="amenity" v="restaurant"/>
            <tag k="cuisine" v="french"/>
            <tag k="addr:city" v="Strasbourg"/>
          </node>
        </osm>`;

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        text: async () => mockOSMXML,
      });

      const result = await loadOSMData();

      expect(result.features[0].properties.name).toBe("Restaurant Test");
      expect(result.features[0].properties.amenity).toBe("restaurant");
      expect(result.features[0].properties.cuisine).toBe("french");
      expect(result.features[0].properties["addr:city"]).toBe("Strasbourg");
    });

    it("should extract all tags from ways", async () => {
      const mockOSMXML = `<?xml version="1.0"?>
        <osm>
          <node id="1" lat="48.58" lon="7.75"/>
          <node id="2" lat="48.59" lon="7.76"/>
          <way id="100">
            <nd ref="1"/>
            <nd ref="2"/>
            <tag k="name" v="Avenue Test"/>
            <tag k="highway" v="primary"/>
            <tag k="lanes" v="2"/>
          </way>
        </osm>`;

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        text: async () => mockOSMXML,
      });

      const result = await loadOSMData();

      const wayFeature = result.features.find(f => f.geometry.type === "LineString");
      expect(wayFeature?.properties.name).toBe("Avenue Test");
      expect(wayFeature?.properties.highway).toBe("primary");
      expect(wayFeature?.properties.lanes).toBe("2");
    });

    it("should include nodes with only housenumber", async () => {
      const mockOSMXML = `<?xml version="1.0"?>
        <osm>
          <node id="1" lat="48.58" lon="7.75">
            <tag k="addr:housenumber" v="5"/>
          </node>
        </osm>`;

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        text: async () => mockOSMXML,
      });

      const result = await loadOSMData();

      expect(result.features.length).toBe(1);
      expect(result.features[0].properties["addr:housenumber"]).toBe("5");
    });

    it("should include nodes with only street name", async () => {
      const mockOSMXML = `<?xml version="1.0"?>
        <osm>
          <node id="1" lat="48.58" lon="7.75">
            <tag k="addr:street" v="Rue de la Paix"/>
          </node>
        </osm>`;

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        text: async () => mockOSMXML,
      });

      const result = await loadOSMData();

      expect(result.features.length).toBe(1);
      expect(result.features[0].properties["addr:street"]).toBe("Rue de la Paix");
    });
  });
});
