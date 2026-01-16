import { describe, it, expect } from "vitest";
import {
  API_BASE_URL,
  SearchBar,
  POIModal,
  EquipmentModal,
  ExportButton,
  PlacementModeButton,
  PlacementIndicator,
  MapControls,
} from "~/components/map/index";

describe("map/index exports", () => {
  it("should export API_BASE_URL constant", () => {
    expect(API_BASE_URL).toBeDefined();
    expect(typeof API_BASE_URL).toBe("string");
  });

  it("should export SearchBar component", () => {
    expect(SearchBar).toBeDefined();
    expect(typeof SearchBar).toBe("function");
  });

  it("should export POIModal component", () => {
    expect(POIModal).toBeDefined();
    expect(typeof POIModal).toBe("function");
  });

  it("should export EquipmentModal component", () => {
    expect(EquipmentModal).toBeDefined();
    expect(typeof EquipmentModal).toBe("function");
  });

  it("should export ExportButton component", () => {
    expect(ExportButton).toBeDefined();
    expect(typeof ExportButton).toBe("function");
  });

  it("should export PlacementModeButton component", () => {
    expect(PlacementModeButton).toBeDefined();
    expect(typeof PlacementModeButton).toBe("function");
  });

  it("should export PlacementIndicator component", () => {
    expect(PlacementIndicator).toBeDefined();
    expect(typeof PlacementIndicator).toBe("function");
  });

  it("should export MapControls component", () => {
    expect(MapControls).toBeDefined();
    expect(typeof MapControls).toBe("function");
  });
});
