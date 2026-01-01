import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import DataTransferPage, { meta, clientLoader } from "~/routes/dataTransfer";

// Mock dependencies
vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    redirect: vi.fn((path: string) => {
      throw new Error(`Redirect to ${path}`);
    }),
    useLoaderData: vi.fn(() => ({ events: [] })),
  };
});

vi.mock("~/components/map/SideMenu", () => ({
  SideMenu: ({ children }: any) => <div data-testid="side-menu">{children}</div>,
}));

vi.mock("~/components/shared/EventHeader", () => ({
  EventHeader: ({ children }: any) => (
    <div data-testid="event-header">{children}</div>
  ),
}));

vi.mock("qrcode", () => ({
  default: {
    toCanvas: vi.fn(),
  },
}));

describe("dataTransfer.tsx", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  describe("meta function", () => {
    it("should return meta tags", () => {
      const result = meta();
      expect(Array.isArray(result)).toBe(true);
      expect(result[0]).toHaveProperty("title");
      expect(result[0].title).toContain("Envoi de données");
    });
  });

  describe("clientLoader", () => {
    it("should redirect if not authenticated", async () => {
      await expect(clientLoader()).rejects.toThrow("Redirect to /");
    });

    it("should fetch events when authenticated", async () => {
      sessionStorage.setItem("authenticated", "true");
      const mockEvents = [{ id: 1, name: "Event 1" }];
      
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvents,
      });

      const result = await clientLoader();
      expect(result).toEqual({ events: mockEvents });
    });

    it("should return empty events on fetch error", async () => {
      sessionStorage.setItem("authenticated", "true");
      
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
      });

      const result = await clientLoader();
      expect(result).toEqual({ events: [] });
    });
  });

  describe("DataTransferPage component", () => {
    beforeEach(() => {
      (global.fetch as any).mockResolvedValue({
        ok: true,
        json: async () => ({ ip: "127.0.0.1", port: 4000 }),
      });
    });

    it("should render the component", () => {
      const { container } = render(<DataTransferPage />);
      expect(container).toBeInTheDocument();
    });

    it("should render canvas elements for QR codes", () => {
      const { container } = render(<DataTransferPage />);
      
      const canvases = container.querySelectorAll("canvas");
      expect(canvases.length).toBeGreaterThan(0);
    });

    it("should handle empty events list", () => {
      const { container } = render(<DataTransferPage />);
      expect(container).toBeInTheDocument();
    });
  });
});
