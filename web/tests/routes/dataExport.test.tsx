import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import DataExportRoute, { loader, clientLoader } from "~/routes/dataExport";

// Mock dependencies
vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    redirect: vi.fn((path: string) => {
      throw new Error(`Redirect to ${path}`);
    }),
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
  toCanvas: vi.fn(),
}));

describe("dataExport.tsx", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  describe("loader", () => {
    it("should redirect if no eventId param", () => {
      const request = new Request("http://localhost/dataExport");

      expect(() => loader({ request })).toThrow("Redirect to /projectSelection");
    });

    it("should return exportId when eventId param exists", () => {
      const request = new Request("http://localhost/dataExport?eventId=123");

      const result = loader({ request });
      expect(result).toEqual({ exportId: "123" });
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

    it("should return empty array if fetch fails", async () => {
      sessionStorage.setItem("authenticated", "true");
      
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
      });

      const result = await clientLoader();
      expect(result).toEqual({ events: [] });
    });
  });

  describe("DataExportRoute component", () => {
    it("should render with exportId", () => {
      const loaderData = { exportId: "123" };
      const { container } = render(
        <DataExportRoute loaderData={loaderData} />
      );

      expect(container).toBeInTheDocument();
    });

    it("should render with events data", () => {
      const loaderData = { events: [{ id: 1, name: "Event 1" }] };
      const { container } = render(
        <DataExportRoute loaderData={loaderData} />
      );

      expect(container).toBeInTheDocument();
    });

    it("should handle null exportId", () => {
      const loaderData = { events: [] };
      const { container } = render(
        <DataExportRoute loaderData={loaderData} />
      );

      expect(container).toBeInTheDocument();
    });

    it("should render canvas element", () => {
      const loaderData = { exportId: "123" };
      const { container } = render(
        <DataExportRoute loaderData={loaderData} />
      );

      const canvas = container.querySelector("canvas");
      expect(canvas).toBeInTheDocument();
    });
  });
});
