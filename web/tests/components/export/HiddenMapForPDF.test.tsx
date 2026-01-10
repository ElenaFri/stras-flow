import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import { HiddenMapForPDF } from "~/components/export/HiddenMapForPDF";

// Mock Leaflet
vi.mock("leaflet", () => ({
  default: {
    map: vi.fn(() => ({
      setView: vi.fn().mockReturnThis(),
      remove: vi.fn(),
    })),
    tileLayer: vi.fn(() => ({
      addTo: vi.fn(),
    })),
  },
}));

describe("HiddenMapForPDF", () => {
  const mockOnMapReady = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("devrait rendre une div cachée", () => {
    const { container } = render(
      <HiddenMapForPDF onMapReady={mockOnMapReady} />
    );

    const hiddenDiv = container.firstChild as HTMLElement;
    expect(hiddenDiv).toBeDefined();
    expect(hiddenDiv.style.position).toBe("absolute");
    expect(hiddenDiv.style.visibility).toBe("hidden");
  });

  it("devrait avoir les bonnes dimensions pour la capture", () => {
    const { container } = render(
      <HiddenMapForPDF onMapReady={mockOnMapReady} />
    );

    const hiddenDiv = container.firstChild as HTMLElement;
    expect(hiddenDiv.style.width).toBe("800px");
    expect(hiddenDiv.style.height).toBe("600px");
  });

  it("devrait contenir un conteneur avec classe leaflet-container", () => {
    const { container } = render(
      <HiddenMapForPDF onMapReady={mockOnMapReady} />
    );

    const leafletContainer = container.querySelector(".leaflet-container");
    expect(leafletContainer).toBeDefined();
  });

  it("devrait avoir pointerEvents désactivé", () => {
    const { container } = render(
      <HiddenMapForPDF onMapReady={mockOnMapReady} />
    );

    const hiddenDiv = container.firstChild as HTMLElement;
    expect(hiddenDiv.style.pointerEvents).toBe("none");
  });
});
