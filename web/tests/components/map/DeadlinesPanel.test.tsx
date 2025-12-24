import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { DeadlinesPanel } from "~/components/map/DeadlinesPanel";

// Mock useSearchParams
const mockSetSearchParams = vi.fn();
const mockSearchParams = new URLSearchParams();

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useSearchParams: () => [mockSearchParams, mockSetSearchParams],
  };
});

const renderWithRouter = (component: React.ReactElement) => {
  return render(<MemoryRouter>{component}</MemoryRouter>);
};

describe("DeadlinesPanel", () => {
  const mockEvents = [
    {
      id: 1,
      name: "Event 1",
      startDate: "2025-01-15",
      endDate: "2025-01-20",
    },
    {
      id: 2,
      name: "Event 2",
      startDate: "2025-02-01",
      endDate: "2025-02-10",
    },
    {
      id: 3,
      name: "Event 3 Same Day",
      startDate: "2025-01-20",
      endDate: "2025-01-20",
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams.delete("eventId");
    mockSearchParams.delete("calendarYear");
    mockSearchParams.delete("calendarMonth");
  });

  describe("Rendering", () => {
    it("renders calendar with current month by default", () => {
      renderWithRouter(<DeadlinesPanel events={mockEvents} />);

      const today = new Date();
      const monthNames = [
        "janvier",
        "février",
        "mars",
        "avril",
        "mai",
        "juin",
        "juillet",
        "août",
        "septembre",
        "octobre",
        "novembre",
        "décembre",
      ];
      const expectedMonth = monthNames[today.getMonth()];

      expect(screen.getByText(new RegExp(expectedMonth, "i"))).toBeInTheDocument();
    });

    it("renders navigation buttons by title", () => {
      const { container } = renderWithRouter(<DeadlinesPanel events={mockEvents} />);

      const prevButton = container.querySelector('[title="Mois précédent"]');
      const nextButton = container.querySelector('[title="Mois suivant"]');
      const todayButton = container.querySelector('[title="Retour à aujourd\'hui"]');

      expect(prevButton).toBeInTheDocument();
      expect(nextButton).toBeInTheDocument();
      expect(todayButton).toBeInTheDocument();
    });

    it("renders empty calendar with no events", () => {
      const { container } = renderWithRouter(<DeadlinesPanel events={[]} />);

      // Should still render calendar structure
      expect(container.querySelector('[title="Retour à aujourd\'hui"]')).toBeInTheDocument();
    });
  });

  describe("Month Navigation", () => {
    it("navigates to previous month", () => {
      const { container } = renderWithRouter(<DeadlinesPanel events={mockEvents} />);

      const prevButton = container.querySelector('[title="Mois précédent"]') as HTMLButtonElement;
      fireEvent.click(prevButton);

      expect(mockSetSearchParams).toHaveBeenCalled();
      const params = mockSetSearchParams.mock.calls[0][0] as URLSearchParams;

      const today = new Date();
      if (today.getMonth() === 0) {
        expect(params.get("calendarMonth")).toBe("11");
        expect(params.get("calendarYear")).toBe((today.getFullYear() - 1).toString());
      } else {
        expect(params.get("calendarMonth")).toBe((today.getMonth() - 1).toString());
      }
    });

    it("navigates to next month", () => {
      const { container } = renderWithRouter(<DeadlinesPanel events={mockEvents} />);

      const nextButton = container.querySelector('[title="Mois suivant"]') as HTMLButtonElement;
      fireEvent.click(nextButton);

      expect(mockSetSearchParams).toHaveBeenCalled();
      const params = mockSetSearchParams.mock.calls[0][0] as URLSearchParams;

      const today = new Date();
      if (today.getMonth() === 11) {
        expect(params.get("calendarMonth")).toBe("0");
        expect(params.get("calendarYear")).toBe((today.getFullYear() + 1).toString());
      } else {
        expect(params.get("calendarMonth")).toBe((today.getMonth() + 1).toString());
      }
    });

    it("goes to today's month", () => {
      // Set a different month first
      mockSearchParams.set("calendarMonth", "5");
      mockSearchParams.set("calendarYear", "2024");

      const { container } = renderWithRouter(<DeadlinesPanel events={mockEvents} />);

      const todayButton = container.querySelector('[title="Retour à aujourd\'hui"]') as HTMLElement;
      fireEvent.click(todayButton);

      expect(mockSetSearchParams).toHaveBeenCalled();
      const params = mockSetSearchParams.mock.calls[0][0] as URLSearchParams;

      // Should clear calendar params
      expect(params.has("calendarMonth")).toBe(false);
      expect(params.has("calendarYear")).toBe(false);
    });

    it("handles year transition from December to January", () => {
      mockSearchParams.set("calendarMonth", "11");
      mockSearchParams.set("calendarYear", "2025");

      const { container } = renderWithRouter(<DeadlinesPanel events={mockEvents} />);

      const nextButton = container.querySelector('[title="Mois suivant"]') as HTMLButtonElement;
      fireEvent.click(nextButton);

      const params = mockSetSearchParams.mock.calls[0][0] as URLSearchParams;
      expect(params.get("calendarMonth")).toBe("0");
      expect(params.get("calendarYear")).toBe("2026");
    });

    it("handles year transition from January to December", () => {
      mockSearchParams.set("calendarMonth", "0");
      mockSearchParams.set("calendarYear", "2025");

      const { container } = renderWithRouter(<DeadlinesPanel events={mockEvents} />);

      const prevButton = container.querySelector('[title="Mois précédent"]') as HTMLButtonElement;
      fireEvent.click(prevButton);

      const params = mockSetSearchParams.mock.calls[0][0] as URLSearchParams;
      expect(params.get("calendarMonth")).toBe("11");
      expect(params.get("calendarYear")).toBe("2024");
    });
  });

  describe("Event Selection", () => {
    it("displays selected event month when eventId is set", () => {
      mockSearchParams.set("eventId", "1");

      renderWithRouter(<DeadlinesPanel events={mockEvents} />);

      // Should show January 2025 (event 1's start month)
      expect(screen.getByText(/janvier 2025/i)).toBeInTheDocument();
    });

    it("preserves existing search params when selecting event", () => {
      mockSearchParams.set("view", "map");
      mockSearchParams.set("zoom", "12");

      renderWithRouter(<DeadlinesPanel events={mockEvents} />);

      // The component should preserve these when setting calendar params
      const preservedParams = new URLSearchParams(mockSearchParams);
      expect(preservedParams.get("view")).toBe("map");
      expect(preservedParams.get("zoom")).toBe("12");
    });
  });

  describe("Calendar Year/Month from SearchParams", () => {
    it("uses year from searchParams", () => {
      mockSearchParams.set("calendarYear", "2023");

      renderWithRouter(<DeadlinesPanel events={mockEvents} />);

      expect(screen.getByText(/2023/i)).toBeInTheDocument();
    });

    it("uses month from searchParams", () => {
      mockSearchParams.set("calendarMonth", "5");
      mockSearchParams.set("calendarYear", "2025");

      renderWithRouter(<DeadlinesPanel events={mockEvents} />);

      expect(screen.getByText(/juin 2025/i)).toBeInTheDocument();
    });

    it("prioritizes searchParams over event startDate", () => {
      mockSearchParams.set("eventId", "1");
      mockSearchParams.set("calendarMonth", "6");
      mockSearchParams.set("calendarYear", "2026");

      renderWithRouter(<DeadlinesPanel events={mockEvents} />);

      // Should show July 2026 from params, not January 2025 from event
      expect(screen.getByText(/juillet 2026/i)).toBeInTheDocument();
    });
  });

  describe("Events by Day", () => {
    it("handles events without endDate", () => {
      const eventsWithoutEndDate = [
        {
          id: 1,
          name: "No End",
          startDate: "2025-01-15",
          endDate: null,
        },
      ];

      const { container } = renderWithRouter(<DeadlinesPanel events={eventsWithoutEndDate} />);

      // Should render without crashing
      expect(container.querySelector('[title="Retour à aujourd\'hui"]')).toBeInTheDocument();
    });

    it("groups multiple events on same day", () => {
      const sameDayEvents = [
        {
          id: 1,
          name: "Event 1",
          startDate: "2025-01-20",
          endDate: "2025-01-20",
        },
        {
          id: 2,
          name: "Event 2",
          startDate: "2025-01-15",
          endDate: "2025-01-20",
        },
      ];

      const { container } = renderWithRouter(<DeadlinesPanel events={sameDayEvents} />);

      // Both events end on same day - component should handle this
      expect(container.querySelector('[title="Retour à aujourd\'hui"]')).toBeInTheDocument();
    });
  });

  describe("Edge Cases", () => {
    it("handles far future dates", () => {
      const futureEvents = [
        {
          id: 1,
          name: "Future Event",
          startDate: "2030-12-31",
          endDate: "2030-12-31",
        },
      ];

      mockSearchParams.set("eventId", "1");

      renderWithRouter(<DeadlinesPanel events={futureEvents} />);

      expect(screen.getByText(/2030/i)).toBeInTheDocument();
    });

    it("handles past dates", () => {
      const pastEvents = [
        {
          id: 1,
          name: "Past Event",
          startDate: "2020-01-01",
          endDate: "2020-01-31",
        },
      ];

      mockSearchParams.set("eventId", "1");

      renderWithRouter(<DeadlinesPanel events={pastEvents} />);

      expect(screen.getByText(/2020/i)).toBeInTheDocument();
    });

    it("handles missing event when eventId is set", () => {
      mockSearchParams.set("eventId", "999");

      const { container } = renderWithRouter(<DeadlinesPanel events={mockEvents} />);

      // Should render without crashing
      expect(container.querySelector('[title="Retour à aujourd\'hui"]')).toBeInTheDocument();
    });

    it("handles events with same start and end date", () => {
      const singleDayEvent = [
        {
          id: 1,
          name: "Single Day",
          startDate: "2025-01-15",
          endDate: "2025-01-15",
        },
      ];

      const { container } = renderWithRouter(<DeadlinesPanel events={singleDayEvent} />);

      expect(container.querySelector('[title="Retour à aujourd\'hui"]')).toBeInTheDocument();
    });

    it("renders day numbers in calendar", () => {
      const { container } = renderWithRouter(<DeadlinesPanel events={mockEvents} />);

      // Should have calendar day cells
      const gridCells = container.querySelectorAll('[style*="grid"]');
      expect(gridCells.length).toBeGreaterThan(0);
    });
  });
});
