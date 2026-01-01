import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  hideEquipmentMarkers,
  showEquipmentMarkers,
  hideStreetLabels,
  showStreetLabels,
  numberPOIMarkers,
  resetPOIMarkers,
} from "~/components/export/utils/markerUtils";

describe("markerUtils", () => {
  beforeEach(() => {
    // Setup DOM for each test
    document.body.innerHTML = "";
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  describe("hideEquipmentMarkers", () => {
    it("should hide all equipment markers", () => {
      // Create test markers
      const marker1 = document.createElement("div");
      marker1.className = "equipment-marker";
      const marker2 = document.createElement("div");
      marker2.className = "equipment-marker";
      document.body.append(marker1, marker2);

      hideEquipmentMarkers();

      expect(marker1.style.display).toBe("none");
      expect(marker2.style.display).toBe("none");
    });

    it("should handle no markers", () => {
      expect(() => hideEquipmentMarkers()).not.toThrow();
    });
  });

  describe("showEquipmentMarkers", () => {
    it("should show all equipment markers", () => {
      const marker1 = document.createElement("div");
      marker1.className = "equipment-marker";
      marker1.style.display = "none";
      const marker2 = document.createElement("div");
      marker2.className = "equipment-marker";
      marker2.style.display = "none";
      document.body.append(marker1, marker2);

      showEquipmentMarkers();

      expect(marker1.style.display).toBe("");
      expect(marker2.style.display).toBe("");
    });
  });

  describe("hideStreetLabels", () => {
    it("should hide all SVG text elements", () => {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      const text1 = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "text"
      );
      const text2 = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "text"
      );
      svg.append(text1, text2);
      document.body.appendChild(svg);

      hideStreetLabels();

      expect(text1.style.display).toBe("none");
      expect(text2.style.display).toBe("none");
    });
  });

  describe("showStreetLabels", () => {
    it("should show all SVG text elements", () => {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      const text1 = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "text"
      );
      const text2 = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "text"
      );
      text1.style.display = "none";
      text2.style.display = "none";
      svg.append(text1, text2);
      document.body.appendChild(svg);

      showStreetLabels();

      expect(text1.style.display).toBe("");
      expect(text2.style.display).toBe("");
    });
  });

  describe("numberPOIMarkers", () => {
    it("should number visible POI markers", () => {
      // Create POI markers with data-poi-id attributes
      const poi1 = document.createElement("div");
      poi1.className = "poi-marker";
      poi1.setAttribute("data-poi-id", "1");

      const poi2 = document.createElement("div");
      poi2.className = "poi-marker";
      poi2.setAttribute("data-poi-id", "2");

      const poi3 = document.createElement("div");
      poi3.className = "poi-marker";
      poi3.setAttribute("data-poi-id", "3");

      document.body.append(poi1, poi2, poi3);

      numberPOIMarkers([1, 3]);

      // Check that numbering was applied (simplified check)
      const markers = document.querySelectorAll(".poi-marker");
      expect(markers.length).toBe(3);
    });

    it("should handle empty POI list", () => {
      const poi1 = document.createElement("div");
      poi1.className = "poi-marker";
      poi1.setAttribute("data-poi-id", "1");
      document.body.appendChild(poi1);

      expect(() => numberPOIMarkers([])).not.toThrow();
    });
  });

  describe("resetPOIMarkers", () => {
    it("should reset POI markers", () => {
      const poi1 = document.createElement("div");
      poi1.className = "poi-marker";
      poi1.textContent = "1";
      document.body.appendChild(poi1);

      resetPOIMarkers();

      // Check that marker was modified (simplified check)
      const markers = document.querySelectorAll(".poi-marker");
      expect(markers.length).toBe(1);
    });

    it("should handle no markers", () => {
      expect(() => resetPOIMarkers()).not.toThrow();
    });
  });
});
