import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { action } from "~/routes/projectSelection.events.new";
import CreateEvent from "~/routes/projectSelection.events.new";

const mockNavigate = vi.fn();
const mockSetSearchParams = vi.fn();

// Mock dependencies
vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useSearchParams: vi.fn(() => [
      new URLSearchParams("step=1&name=Test&startDate=2024-01-01&endDate=2024-01-02&description=Desc&securityZones=[]&currentZoneName="),
      mockSetSearchParams,
    ]),
    useNavigate: vi.fn(() => mockNavigate),
    redirect: vi.fn((path: string) => {
      throw new Error(`Redirect to ${path}`);
    }),
  };
});

vi.mock("~/components/common/DraggableModal", () => ({
  DraggableModal: ({ children, title }: any) => (
    <div data-testid="draggable-modal" title={title}>{children}</div>
  ),
}));

vi.mock("~/components/events/EventFormStep1", () => ({
  EventFormStep1: () => <div data-testid="step1" />,
}));

vi.mock("~/components/events/EventFormStep2", () => ({
  EventFormStep2: () => <div data-testid="step2" />,
}));

vi.mock("~/components/events/EventFormStep3", () => ({
  EventFormStep3: () => <div data-testid="step3" />,
}));

vi.mock("~/components/events/EventFormStep4", () => ({
  EventFormStep4: () => <div data-testid="step4" />,
}));

describe("projectSelection.events.new.tsx", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  describe("action", () => {
    it("should create event and redirect when intent is create-event", async () => {
      const mockEvent = { id: 123, title: "New Event" };
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvent,
      });

      const securityZones = [
        { name: "Zone 1", coordinates: [[0, 0], [1, 1]] },
      ];

      const formData = new URLSearchParams({
        intent: "create-event",
        name: "New Event",
        description: "Description",
        startDate: "2024-01-01",
        endDate: "2024-01-02",
        securityZones: JSON.stringify(securityZones),
      });

      const request = {
        formData: async () => formData,
      };

      await expect(action({ request } as any)).rejects.toThrow(
        "Redirect to /map?eventId=123"
      );

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/events"),
        expect.objectContaining({
          method: "POST",
          headers: { "Content-Type": "application/json" },
        })
      );
    });

    it("should return null if no securityZones", async () => {
      const formData = new URLSearchParams({
        intent: "create-event",
        name: "New Event",
      });

      const request = {
        formData: async () => formData,
      };

      const result = await action({ request } as any);
      expect(result).toBeNull();
    });

    it("should return null if fetch fails", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
      });

      const formData = new URLSearchParams({
        intent: "create-event",
        securityZones: JSON.stringify([{ name: "Zone" }]),
      });

      const request = {
        formData: async () => formData,
      };

      const result = await action({ request } as any);
      expect(result).toBeNull();
    });

    it("should return null if intent is not create-event", async () => {
      const formData = new URLSearchParams({
        intent: "other",
      });

      const request = {
        formData: async () => formData,
      };

      const result = await action({ request } as any);
      expect(result).toBeNull();
    });
  });

  describe("Component", () => {
    it("should render step 1 by default", () => {
      render(<CreateEvent />);
      expect(screen.getByTestId("step1")).toBeInTheDocument();
    });

    it("should render draggable modal", () => {
      render(<CreateEvent />);
      
      expect(screen.getByTestId("draggable-modal")).toBeInTheDocument();
    });
  });
});
