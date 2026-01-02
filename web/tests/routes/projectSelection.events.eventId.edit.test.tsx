import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { loader, clientLoader, action } from "~/routes/projectSelection.events.$eventId.edit";
import EditEventFromSelection from "~/routes/projectSelection.events.$eventId.edit";

const mockNavigate = vi.fn();

// Mock dependencies
vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useLoaderData: vi.fn(() => ({ 
      event: { 
        id: 1, 
        title: "Event Test", 
        description: "Desc",
        startDate: "2024-01-01",
        endDate: "2024-01-02"
      }, 
      eventId: "1" 
    })),
    useNavigate: vi.fn(() => mockNavigate),
    redirect: vi.fn((path: string) => {
      throw new Error(`Redirect to ${path}`);
    }),
    Form: ({ children, method }: any) => <form method={method}>{children}</form>,
  };
});

vi.mock("~/components/map/DateCalendar", () => ({
  DateCalendar: ({ onSelect }: any) => (
    <div data-testid="date-calendar" onClick={() => onSelect?.("2024-01-01")} />
  ),
}));

vi.mock("~/components/common/DraggableModal", () => ({
  DraggableModal: ({ children, title }: any) => (
    <div data-testid="draggable-modal" title={title}>
      {children}
    </div>
  ),
}));

describe("projectSelection.events.$eventId.edit.tsx", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  describe("loader", () => {
    it("should fetch event by id", async () => {
      const mockEvent = { id: 1, title: "Test Event" };
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvent,
      });

      const params = { eventId: "1" };
      const result = await loader({ params } as any);

      expect(result).toEqual({ event: mockEvent, eventId: "1" });
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/events/1")
      );
    });

    it("should throw error if event not found", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
      });

      const params = { eventId: "1" };
      await expect(loader({ params } as any)).rejects.toThrow();
    });
  });

  describe("clientLoader", () => {
    it("should call serverLoader", async () => {
      const mockServerLoader = vi.fn().mockResolvedValue({ event: {}, eventId: "1" });
      const result = await clientLoader({ serverLoader: mockServerLoader } as any);

      expect(mockServerLoader).toHaveBeenCalled();
      expect(result).toEqual({ event: {}, eventId: "1" });
    });
  });

  describe("action", () => {
    it("should update event and redirect", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
      });

      const formData = new URLSearchParams({
        title: "Updated Event",
        description: "Description",
        startDate: "2024-01-01",
        endDate: "2024-01-02",
      });

      const request = {
        formData: async () => formData,
      };

      const params = { eventId: "1" };

      await expect(
        action({ params, request } as any)
      ).rejects.toThrow("Redirect to /projectSelection");

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/events/1"),
        expect.objectContaining({
          method: "PUT",
          headers: { "Content-Type": "application/json" },
        })
      );
    });
  });
});
