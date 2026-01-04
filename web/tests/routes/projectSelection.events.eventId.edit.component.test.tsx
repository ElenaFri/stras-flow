import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { loader, clientLoader, action } from "~/routes/projectSelection.events.$eventId.edit";
import EditEventFromSelection from "~/routes/projectSelection.events.$eventId.edit";

const mockNavigate = vi.fn();
let mockLoaderData = {
  event: {
    id: 1,
    title: "Test Event",
    description: "Test description",
    startDate: "2024-01-15",
    endDate: "2024-12-31",
  },
  eventId: "1",
};

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useLoaderData: () => mockLoaderData,
    useNavigate: () => mockNavigate,
    Form: ({ children, ...props }: any) => <form {...props}>{children}</form>,
    redirect: vi.fn((path: string) => {
      throw new Error(`Redirect to ${path}`);
    }),
  };
});

vi.mock("~/components/map/DateCalendar", () => ({
  DateCalendar: ({ selectedDate, onSelect }: any) => (
    <div data-testid="date-calendar">
      <input
        type="date"
        value={selectedDate}
        onChange={(e) => onSelect(e.target.value)}
        data-testid="date-input"
      />
    </div>
  ),
}));

vi.mock("~/components/common/DraggableModal", () => ({
  DraggableModal: ({ children, isOpen, onClose, title }: any) => (
    <div data-testid="draggable-modal">
      <div data-testid="modal-title">{title}</div>
      <button onClick={onClose} data-testid="modal-close">
        Close
      </button>
      {children}
    </div>
  ),
}));

describe("projectSelection.events.$eventId.edit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
    mockLoaderData = {
      event: {
        id: 1,
        title: "Test Event",
        description: "Test description",
        startDate: "2024-01-15",
        endDate: "2024-12-31",
      },
      eventId: "1",
    };
  });

  describe("loader", () => {
    it("should fetch event data", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockLoaderData.event,
      });

      const result = await loader({ params: { eventId: "1" } } as any);

      expect(result.event).toEqual(mockLoaderData.event);
      expect(result.eventId).toBe("1");
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/events/1")
      );
    });

    it("should throw error if event not found", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
      });

      await expect(
        loader({ params: { eventId: "1" } } as any)
      ).rejects.toThrow("Événement introuvable");
    });
  });

  describe("clientLoader", () => {
    it("should call serverLoader", async () => {
      const serverLoader = vi.fn(async () => mockLoaderData);

      const result = await clientLoader({ serverLoader } as any);

      expect(serverLoader).toHaveBeenCalled();
      expect(result.event).toEqual(mockLoaderData.event);
    });
  });

  describe("action", () => {
    it("should update event and redirect", async () => {
      const formData = new FormData();
      formData.append("title", "Updated Event");
      formData.append("description", "Updated description");
      formData.append("startDate", "2024-02-01");
      formData.append("endDate", "2024-12-31");

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
      });

      await expect(
        action({
          params: { eventId: "1" },
          request: { formData: async () => formData } as any,
        } as any)
      ).rejects.toThrow(/Redirect to \/projectSelection/);

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/events/1"),
        expect.objectContaining({
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: "Updated Event",
            description: "Updated description",
            startDate: "2024-02-01",
            endDate: "2024-12-31",
          }),
        })
      );
    });

    it("should handle empty description", async () => {
      const formData = new FormData();
      formData.append("title", "Event Title");
      formData.append("startDate", "2024-01-01");
      formData.append("endDate", "2024-12-31");

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
      });

      await expect(
        action({
          params: { eventId: "1" },
          request: { formData: async () => formData } as any,
        } as any)
      ).rejects.toThrow(/Redirect to \/projectSelection/);
    });
  });

  describe("EditEventFromSelection component", () => {
    it("should render modal with title", () => {
      render(<EditEventFromSelection />);
      expect(screen.getByTestId("modal-title")).toHaveTextContent(
        "Modifier l'événement"
      );
    });

    it("should render event title input with default value", () => {
      render(<EditEventFromSelection />);
      const input = screen.getByDisplayValue("Test Event");
      expect(input).toBeInTheDocument();
      expect(input).toHaveAttribute("name", "title");
    });

    it("should render description textarea with default value", () => {
      render(<EditEventFromSelection />);
      const textarea = screen.getByDisplayValue("Test description");
      expect(textarea).toBeInTheDocument();
      expect(textarea).toHaveAttribute("name", "description");
    });

    it("should render two DateCalendar components", () => {
      render(<EditEventFromSelection />);
      const calendars = screen.getAllByTestId("date-calendar");
      expect(calendars).toHaveLength(2);
    });

    it("should navigate back on cancel", () => {
      render(<EditEventFromSelection />);
      const cancelButton = screen.getByText("Annuler");
      fireEvent.click(cancelButton);
      expect(mockNavigate).toHaveBeenCalledWith("/projectSelection");
    });

    it("should navigate back on modal close", () => {
      render(<EditEventFromSelection />);
      fireEvent.click(screen.getByTestId("modal-close"));
      expect(mockNavigate).toHaveBeenCalledWith("/projectSelection");
    });

    it("should update start date on calendar change", () => {
      render(<EditEventFromSelection />);
      const dateInputs = screen.getAllByTestId("date-input");
      fireEvent.change(dateInputs[0], { target: { value: "2024-03-01" } });
      expect(dateInputs[0]).toHaveValue("2024-03-01");
    });

    it("should update end date on calendar change", () => {
      render(<EditEventFromSelection />);
      const dateInputs = screen.getAllByTestId("date-input");
      fireEvent.change(dateInputs[1], { target: { value: "2024-12-31" } });
      expect(dateInputs[1]).toHaveValue("2024-12-31");
    });

    it("should render submit button", () => {
      render(<EditEventFromSelection />);
      expect(screen.getByText("Sauvegarder")).toBeInTheDocument();
    });

    it("should have required attribute on title input", () => {
      render(<EditEventFromSelection />);
      const input = screen.getByDisplayValue("Test Event");
      expect(input).toHaveAttribute("required");
    });

    it("should initialize dates from event data", () => {
      render(<EditEventFromSelection />);
      const dateInputs = screen.getAllByTestId("date-input");
      expect(dateInputs[0]).toHaveValue("2024-01-15");
      expect(dateInputs[1]).toHaveValue("2024-12-31");
    });
  });
});
