import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  addTextAlongPath,
  removeTextFromPath,
} from "~/components/map/utils/svgHelpers";

describe("svgHelpers", () => {
  let mockLayer: any;
  let mockPath: any;
  let mockSVG: any;

  beforeEach(() => {
    // Create a mock SVG element
    mockSVG = {
      appendChild: vi.fn(),
    };

    // Create a mock path element
    mockPath = {
      id: "",
      getTotalLength: vi.fn(() => 100),
      closest: vi.fn(() => mockSVG),
    };

    // Create a mock layer
    mockLayer = {
      _path: mockPath,
      _textElements: undefined,
    };

    // Mock document.createElementNS
    global.document.createElementNS = vi.fn((namespace, tagName) => {
      if (tagName === "text") {
        return {
          style: {},
          appendChild: vi.fn(),
          setAttribute: vi.fn(),
        };
      }
      if (tagName === "textPath") {
        return {
          textContent: "",
          setAttribute: vi.fn(),
          setAttributeNS: vi.fn(),
        };
      }
      return {};
    }) as any;
  });

  describe("addTextAlongPath", () => {
    it("returns early if layer has no path", () => {
      const layerWithoutPath = { _path: null };
      addTextAlongPath(layerWithoutPath, "Test", {} as any);
      expect(mockSVG.appendChild).not.toHaveBeenCalled();
    });

    it("returns early if path has no parent SVG", () => {
      mockPath.closest = vi.fn(() => null);
      addTextAlongPath(mockLayer, "Test", {} as any);
      expect(mockSVG.appendChild).not.toHaveBeenCalled();
    });

    it("returns early if path is too short for text", () => {
      mockPath.getTotalLength = vi.fn(() => 10); // Very short path
      addTextAlongPath(mockLayer, "Long text string", {} as any);
      expect(mockSVG.appendChild).not.toHaveBeenCalled();
    });

    it("returns early if path has no getTotalLength method", () => {
      mockPath.getTotalLength = undefined;
      addTextAlongPath(mockLayer, "Text", {} as any);
      expect(mockSVG.appendChild).not.toHaveBeenCalled();
    });

    it("creates and adds text element for valid path", () => {
      mockPath.getTotalLength = vi.fn(() => 200); // Long enough path
      addTextAlongPath(mockLayer, "Test", {} as any);

      expect(global.document.createElementNS).toHaveBeenCalledWith(
        "http://www.w3.org/2000/svg",
        "text",
      );
      expect(global.document.createElementNS).toHaveBeenCalledWith(
        "http://www.w3.org/2000/svg",
        "textPath",
      );
      expect(mockSVG.appendChild).toHaveBeenCalled();
    });

    it("assigns unique ID to path", () => {
      mockPath.getTotalLength = vi.fn(() => 200);
      addTextAlongPath(mockLayer, "Test", {} as any);

      expect(mockPath.id).toMatch(/^path-/);
    });

    it("stores text element reference in layer", () => {
      mockPath.getTotalLength = vi.fn(() => 200);
      addTextAlongPath(mockLayer, "Test", {} as any);

      expect(mockLayer._textElements).toBeDefined();
      expect(mockLayer._textElements.length).toBe(1);
    });

    it("appends multiple text elements when called multiple times", () => {
      mockPath.getTotalLength = vi.fn(() => 200);
      addTextAlongPath(mockLayer, "Test 1", {} as any);
      addTextAlongPath(mockLayer, "Test 2", {} as any);

      expect(mockLayer._textElements.length).toBe(2);
    });

    it("calculates text length based on character count", () => {
      // Short text should work on medium path
      mockPath.getTotalLength = vi.fn(() => 60);
      addTextAlongPath(mockLayer, "Hi", {} as any); // 2 chars * 7 = 14px
      expect(mockSVG.appendChild).toHaveBeenCalled();

      mockSVG.appendChild.mockClear();

      // Long text should not work on same path
      const longText = "Very long text string here";
      mockPath.getTotalLength = vi.fn(() => 60);
      addTextAlongPath(mockLayer, longText, {} as any);
      expect(mockSVG.appendChild).not.toHaveBeenCalled();
    });

    it("applies correct SVG text styling", () => {
      mockPath.getTotalLength = vi.fn(() => 200);
      const mockTextElement = {
        style: {},
        appendChild: vi.fn(),
      };

      global.document.createElementNS = vi.fn((namespace, tagName) => {
        if (tagName === "text") return mockTextElement;
        if (tagName === "textPath") {
          return {
            textContent: "",
            setAttribute: vi.fn(),
            setAttributeNS: vi.fn(),
          };
        }
        return {};
      }) as any;

      addTextAlongPath(mockLayer, "Test", {} as any);

      expect(mockTextElement.style).toHaveProperty("fontFamily");
      expect(mockTextElement.style).toHaveProperty("fontSize");
      expect(mockTextElement.style).toHaveProperty("fill");
      expect(mockTextElement.style).toHaveProperty("stroke");
      expect(mockTextElement.style).toHaveProperty("pointerEvents");
    });

    it("sets textPath attributes correctly", () => {
      mockPath.getTotalLength = vi.fn(() => 200);
      const mockTextPath = {
        textContent: "",
        setAttribute: vi.fn(),
        setAttributeNS: vi.fn(),
      };

      global.document.createElementNS = vi.fn((namespace, tagName) => {
        if (tagName === "textPath") return mockTextPath;
        if (tagName === "text") {
          return {
            style: {},
            appendChild: vi.fn(),
          };
        }
        return {};
      }) as any;

      addTextAlongPath(mockLayer, "Test Text", {} as any);

      expect(mockTextPath.setAttributeNS).toHaveBeenCalledWith(
        "http://www.w3.org/1999/xlink",
        "href",
        expect.stringContaining("#path-"),
      );
      expect(mockTextPath.setAttribute).toHaveBeenCalledWith(
        "startOffset",
        "50%",
      );
      expect(mockTextPath.setAttribute).toHaveBeenCalledWith(
        "text-anchor",
        "middle",
      );
      expect(mockTextPath.textContent).toBe("Test Text");
    });
  });

  describe("removeTextFromPath", () => {
    it("does nothing if layer has no text elements", () => {
      const layerWithoutText = {};
      removeTextFromPath(layerWithoutText);
      // Should not throw
      expect(true).toBe(true);
    });

    it("removes all text elements from layer", () => {
      const mockElement1 = {
        parentNode: { removeChild: vi.fn() },
      };
      const mockElement2 = {
        parentNode: { removeChild: vi.fn() },
      };

      mockLayer._textElements = [mockElement1, mockElement2];
      removeTextFromPath(mockLayer);

      expect(mockElement1.parentNode.removeChild).toHaveBeenCalledWith(
        mockElement1,
      );
      expect(mockElement2.parentNode.removeChild).toHaveBeenCalledWith(
        mockElement2,
      );
    });

    it("clears _textElements array", () => {
      const mockElement = {
        parentNode: { removeChild: vi.fn() },
      };
      mockLayer._textElements = [mockElement];

      removeTextFromPath(mockLayer);

      expect(mockLayer._textElements).toEqual([]);
    });

    it("handles elements without parent node gracefully", () => {
      const mockElement = {
        parentNode: null,
      };
      mockLayer._textElements = [mockElement];

      removeTextFromPath(mockLayer);

      expect(mockLayer._textElements).toEqual([]);
    });

    it("removes multiple elements in correct order", () => {
      const removeCalls: number[] = [];
      const mockElement1 = {
        parentNode: {
          removeChild: vi.fn(() => removeCalls.push(1)),
        },
      };
      const mockElement2 = {
        parentNode: {
          removeChild: vi.fn(() => removeCalls.push(2)),
        },
      };
      const mockElement3 = {
        parentNode: {
          removeChild: vi.fn(() => removeCalls.push(3)),
        },
      };

      mockLayer._textElements = [mockElement1, mockElement2, mockElement3];
      removeTextFromPath(mockLayer);

      expect(removeCalls).toEqual([1, 2, 3]);
    });
  });

  describe("integration", () => {
    it("can add and then remove text elements", () => {
      const removeChild = vi.fn();
      mockSVG.appendChild = vi.fn((element: any) => {
        element.parentNode = { removeChild };
      });
      mockPath.getTotalLength = vi.fn(() => 200);

      // Add text
      addTextAlongPath(mockLayer, "Test", {} as any);
      expect(mockLayer._textElements.length).toBe(1);

      // Remove text
      removeTextFromPath(mockLayer);
      expect(removeChild).toHaveBeenCalled();
      expect(mockLayer._textElements).toEqual([]);
    });

    it("handles adding text to layer that already has text", () => {
      const existingElement = {
        parentNode: { removeChild: vi.fn() },
      };
      mockLayer._textElements = [existingElement];
      mockPath.getTotalLength = vi.fn(() => 200);

      addTextAlongPath(mockLayer, "New Text", {} as any);

      expect(mockLayer._textElements.length).toBe(2);
    });
  });

  describe("edge cases", () => {
    it("handles empty text string", () => {
      mockPath.getTotalLength = vi.fn(() => 200);
      addTextAlongPath(mockLayer, "", {} as any);
      expect(mockSVG.appendChild).toHaveBeenCalled();
    });

    it("handles very long text on long path", () => {
      const veryLongText = "A".repeat(100);
      mockPath.getTotalLength = vi.fn(() => 10000);
      addTextAlongPath(mockLayer, veryLongText, {} as any);
      expect(mockSVG.appendChild).toHaveBeenCalled();
    });

    it("handles special characters in text", () => {
      mockPath.getTotalLength = vi.fn(() => 200);
      const specialText = "Rue d'Élysée & Co.";
      addTextAlongPath(mockLayer, specialText, {} as any);
      expect(mockSVG.appendChild).toHaveBeenCalled();
    });

    it("handles path length exactly at threshold", () => {
      const text = "Test"; // 4 * 7 = 28px
      mockPath.getTotalLength = vi.fn(() => 48); // 28 + 20 = 48 (exact threshold)
      addTextAlongPath(mockLayer, text, {} as any);
      // With < comparison, path of exactly 48 should be accepted
      expect(mockSVG.appendChild).toHaveBeenCalled();
    });

    it("handles path length just above threshold", () => {
      const text = "Test"; // 4 * 7 = 28px
      mockPath.getTotalLength = vi.fn(() => 49); // 28 + 20 = 48, so 49 > 48
      addTextAlongPath(mockLayer, text, {} as any);
      expect(mockSVG.appendChild).toHaveBeenCalled();
    });
  });
});
