import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { action } from "~/routes/map.events.new";
import CreateEvent from "~/routes/map.events.new";

// Mock des composants enfants
vi.mock("~/components/events/EventModalWrapper", () => ({
  EventModalWrapper: ({ children }: any) => <div data-testid="modal-wrapper">{children}</div>,
}));

vi.mock("~/components/events/EventFormStep1", () => ({
  EventFormStep1: () => <div data-testid="step1">Step 1</div>,
}));

vi.mock("~/components/events/EventFormStep2", () => ({
  EventFormStep2: () => <div data-testid="step2">Step 2</div>,
}));

vi.mock("~/components/events/EventFormStep3", () => ({
  EventFormStep3: () => <div data-testid="step3">Step 3</div>,
}));

vi.mock("~/components/events/EventFormStep4", () => ({
  EventFormStep4: () => <div data-testid="step4">Step 4</div>,
}));

const mockNavigate = vi.fn();
const mockSetSearchParams = vi.fn();

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useSearchParams: () => [new URLSearchParams(), mockSetSearchParams],
    redirect: vi.fn((path: string) => {
      throw new Error("Redirect to " + path);
    }),
  };
});

describe("map.events.new", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  describe("action", () => {
    it("should create event and redirect", async () => {
      const mockEvent = { id: 123, title: "New Event" };
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvent,
      });

      const formData = new FormData();
      formData.append("intent", "create-event");
      formData.append("name", "New Event");
      formData.append("startDate", "2024-01-01");
      formData.append("endDate", "2024-12-31");
      formData.append("description", "Test description");
      formData.append("securityZones", JSON.stringify([{ name: "Zone 1" }]));

      const request = { formData: async () => formData };

      await expect(action({ request } as any)).rejects.toThrow("Redirect to /map?eventId=123");

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/events"),
        expect.objectContaining({
          method: "POST",
          headers: { "Content-Type": "application/json" },
        })
      );
    });

    it("should return null if no securityZones", async () => {
      const formData = new FormData();
      formData.append("intent", "create-event");
      formData.append("name", "Event");

      const request = { formData: async () => formData };
      const result = await action({ request } as any);
      expect(result).toBeNull();
    });

    it("should return null if API fails", async () => {
      (global.fetch as any).mockResolvedValueOnce({ ok: false });

      const formData = new FormData();
      formData.append("intent", "create-event");
      formData.append("name", "Event");
      formData.append("securityZones", JSON.stringify([{ name: "Zone" }]));

      const request = { formData: async () => formData };
      const result = await action({ request } as any);
      expect(result).toBeNull();
    });

    it("should return null for non-create intent", async () => {
      const formData = new FormData();
      formData.append("intent", "other");

      const request = { formData: async () => formData };
      const result = await action({ request } as any);
      expect(result).toBeNull();
    });
  });

  describe("CreateEvent component", () => {
    it("should render EventModalWrapper", () => {
      render(<CreateEvent />);
      expect(screen.getByTestId("modal-wrapper")).toBeInTheDocument();
    });

    it("should render Step 1 by default", () => {
      render(<CreateEvent />);
      expect(screen.getByTestId("step1")).toBeInTheDocument();
    });
  });
});
