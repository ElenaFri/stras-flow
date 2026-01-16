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
      // Create POI markers with nested div containing data-poi-id
      const poi1 = document.createElement("div");
      poi1.className = "poi-marker";
      const poi1Inner = document.createElement("div");
      poi1Inner.setAttribute("data-poi-id", "1");
      poi1.appendChild(poi1Inner);

      const poi2 = document.createElement("div");
      poi2.className = "poi-marker";
      const poi2Inner = document.createElement("div");
      poi2Inner.setAttribute("data-poi-id", "2");
      poi2.appendChild(poi2Inner);

      const poi3 = document.createElement("div");
      poi3.className = "poi-marker";
      const poi3Inner = document.createElement("div");
      poi3Inner.setAttribute("data-poi-id", "3");
      poi3.appendChild(poi3Inner);

      document.body.append(poi1, poi2, poi3);

      numberPOIMarkers([1, 3]);

      // Check that POI 1 and 3 are numbered and visible
      expect(poi1Inner.textContent).toBe("1");
      expect(poi3Inner.textContent).toBe("2");
      expect(poi1.style.display).toBe("");
      expect(poi3.style.display).toBe("");
      
      // Check that POI 2 is hidden
      expect(poi2.style.display).toBe("none");
    });

    it("should apply correct styles to visible POIs", () => {
      const poi = document.createElement("div");
      poi.className = "poi-marker";
      const poiInner = document.createElement("div");
      poiInner.setAttribute("data-poi-id", "1");
      poi.appendChild(poiInner);
      document.body.appendChild(poi);

      numberPOIMarkers([1]);

      expect(poiInner.style.display).toBe("flex");
      expect(poiInner.style.width).toBe("30px");
      expect(poiInner.style.height).toBe("30px");
      expect(poiInner.style.fontSize).toBe("16px");
      expect(poiInner.style.fontWeight).toBe("bold");
      expect(poiInner.style.borderRadius).toBe("50%");
      expect(poiInner.style.boxShadow).toContain("rgba(0,0,0,0.3)");
    });

    it("should handle empty POI list", () => {
      const poi1 = document.createElement("div");
      poi1.className = "poi-marker";
      const poi1Inner = document.createElement("div");
      poi1Inner.setAttribute("data-poi-id", "1");
      poi1.appendChild(poi1Inner);
      document.body.appendChild(poi1);

      numberPOIMarkers([]);

      expect(poi1.style.display).toBe("none");
    });

    it("should skip markers without data-poi-id div", () => {
      const poi = document.createElement("div");
      poi.className = "poi-marker";
      document.body.appendChild(poi);

      expect(() => numberPOIMarkers([1])).not.toThrow();
    });

    it("should number POIs sequentially", () => {
      const poi1 = document.createElement("div");
      poi1.className = "poi-marker";
      const poi1Inner = document.createElement("div");
      poi1Inner.setAttribute("data-poi-id", "5");
      poi1.appendChild(poi1Inner);

      const poi2 = document.createElement("div");
      poi2.className = "poi-marker";
      const poi2Inner = document.createElement("div");
      poi2Inner.setAttribute("data-poi-id", "10");
      poi2.appendChild(poi2Inner);

      const poi3 = document.createElement("div");
      poi3.className = "poi-marker";
      const poi3Inner = document.createElement("div");
      poi3Inner.setAttribute("data-poi-id", "15");
      poi3.appendChild(poi3Inner);

      document.body.append(poi1, poi2, poi3);

      numberPOIMarkers([5, 10, 15]);

      expect(poi1Inner.textContent).toBe("1");
      expect(poi2Inner.textContent).toBe("2");
      expect(poi3Inner.textContent).toBe("3");
    });
  });

  describe("resetPOIMarkers", () => {
    it("should reset POI marker styles", () => {
      const poi = document.createElement("div");
      poi.className = "poi-marker";
      poi.style.display = "none";
      const poiInner = document.createElement("div");
      poiInner.setAttribute("data-poi-id", "1");
      poiInner.textContent = "1";
      poiInner.style.display = "flex";
      poiInner.style.width = "30px";
      poiInner.style.height = "30px";
      poiInner.style.fontSize = "16px";
      poiInner.style.fontWeight = "bold";
      poiInner.style.color = "#fff";
      poiInner.style.backgroundColor = "#2196F3";
      poiInner.style.borderRadius = "50%";
      poiInner.style.border = "3px solid #fff";
      poiInner.style.boxShadow = "0 2px 6px rgba(0,0,0,0.3)";
      poi.appendChild(poiInner);
      document.body.appendChild(poi);

      resetPOIMarkers();

      expect(poi.style.display).toBe("");
      expect(poiInner.textContent).toBe("");
      expect(poiInner.style.display).toBe("");
      expect(poiInner.style.width).toBe("");
      expect(poiInner.style.height).toBe("");
      expect(poiInner.style.fontSize).toBe("");
      expect(poiInner.style.fontWeight).toBe("");
      expect(poiInner.style.color).toBe("");
      expect(poiInner.style.backgroundColor).toBe("");
      expect(poiInner.style.borderRadius).toBe("");
      expect(poiInner.style.border).toBe("");
      expect(poiInner.style.boxShadow).toBe("");
    });

    it("should handle no markers", () => {
      expect(() => resetPOIMarkers()).not.toThrow();
    });

    it("should handle markers without inner div", () => {
      const poi = document.createElement("div");
      poi.className = "poi-marker";
      document.body.appendChild(poi);

      expect(() => resetPOIMarkers()).not.toThrow();
    });

    it("should reset multiple markers", () => {
      const poi1 = document.createElement("div");
      poi1.className = "poi-marker";
      const poi1Inner = document.createElement("div");
      poi1Inner.setAttribute("data-poi-id", "1");
      poi1Inner.textContent = "1";
      poi1.appendChild(poi1Inner);

      const poi2 = document.createElement("div");
      poi2.className = "poi-marker";
      const poi2Inner = document.createElement("div");
      poi2Inner.setAttribute("data-poi-id", "2");
      poi2Inner.textContent = "2";
      poi2.appendChild(poi2Inner);

      document.body.append(poi1, poi2);

      resetPOIMarkers();

      expect(poi1Inner.textContent).toBe("");
      expect(poi2Inner.textContent).toBe("");
    });
  });
});
