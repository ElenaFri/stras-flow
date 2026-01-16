import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { EventHeader } from "~/components/shared/EventHeader";

// Mock formatDate (it's likely imported from ~/utils/formatters)
vi.mock("~/utils/formatters", () => ({
  formatDate: (isoDate: string) => {
    const date = new Date(isoDate);
    return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
  },
}));

describe("EventHeader", () => {
  let fetchMock: any;

  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();

    // Mock fetch
    fetchMock = vi.fn();
    global.fetch = fetchMock;
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  describe("Rendering", () => {
    it("returns null when no event is selected", () => {
      const { container } = render(<EventHeader />);

      expect(container.firstChild).toBeNull();
    });

    it("returns null when selectedEventId is not in sessionStorage", () => {
      const { container } = render(<EventHeader />);

      expect(container.firstChild).toBeNull();
    });

    it("returns null when event fetch fails", async () => {
      sessionStorage.setItem("selectedEventId", "1");
      fetchMock.mockRejectedValue(new Error("Network error"));

      const { container } = render(<EventHeader />);

      await waitFor(() => {
        expect(container.firstChild).toBeNull();
      });
    });

    it("returns null when selected event is not found in response", async () => {
      sessionStorage.setItem("selectedEventId", "999");
      fetchMock.mockResolvedValue({
        json: async () => [
          { id: 1, title: "Event 1" },
          { id: 2, title: "Event 2" },
        ],
      });

      const { container } = render(<EventHeader />);

      await waitFor(() => {
        expect(container.firstChild).toBeNull();
      });
    });
  });

  describe("Event Data Loading", () => {
    it("fetches events from API when event is selected", async () => {
      sessionStorage.setItem("selectedEventId", "1");
      fetchMock.mockResolvedValue({
        json: async () => [
          {
            id: 1,
            title: "Festival de Strasbourg",
            startDate: "2024-06-15",
            endDate: "2024-06-20",
          },
        ],
      });

      render(<EventHeader />);

      await waitFor(() => {
        expect(fetchMock).toHaveBeenCalledWith(
          expect.stringContaining("/events")
        );
      });
    });

    it("renders event title when data is loaded", async () => {
      sessionStorage.setItem("selectedEventId", "1");
      fetchMock.mockResolvedValue({
        json: async () => [
          {
            id: 1,
            title: "Festival de Strasbourg",
            startDate: "2024-06-15",
          },
        ],
      });

      render(<EventHeader />);

      await waitFor(() => {
        expect(screen.getByText("Festival de Strasbourg")).toBeInTheDocument();
      });
    });
  });

  describe("Date Display", () => {
    it("displays single date with 'le' prefix when no end date", async () => {
      sessionStorage.setItem("selectedEventId", "1");
      fetchMock.mockResolvedValue({
        json: async () => [
          {
            id: 1,
            title: "Event",
            startDate: "2024-06-15",
          },
        ],
      });

      render(<EventHeader />);

      await waitFor(() => {
        expect(screen.getByText(/^le \d/)).toBeInTheDocument();
      });
    });

    it("displays date range with 'du...au' when start and end dates differ", async () => {
      sessionStorage.setItem("selectedEventId", "1");
      fetchMock.mockResolvedValue({
        json: async () => [
          {
            id: 1,
            title: "Event",
            startDate: "2024-06-15",
            endDate: "2024-06-20",
          },
        ],
      });

      render(<EventHeader />);

      await waitFor(() => {
        expect(screen.getByText(/^du \d/)).toBeInTheDocument();
      });
    });

    it("displays single date with 'le' when start and end dates are same day", async () => {
      sessionStorage.setItem("selectedEventId", "1");
      fetchMock.mockResolvedValue({
        json: async () => [
          {
            id: 1,
            title: "Event",
            startDate: "2024-06-15T10:00:00",
            endDate: "2024-06-15T18:00:00",
          },
        ],
      });

      render(<EventHeader />);

      await waitFor(() => {
        const dateText = screen.getByText(/^le \d/);
        expect(dateText).toBeInTheDocument();
        expect(screen.queryByText(/^du \d/)).not.toBeInTheDocument();
      });
    });

    it("does not display date when startDate is missing", async () => {
      sessionStorage.setItem("selectedEventId", "1");
      fetchMock.mockResolvedValue({
        json: async () => [
          {
            id: 1,
            title: "Event Without Date",
          },
        ],
      });

      render(<EventHeader />);

      await waitFor(() => {
        expect(screen.getByText("Event Without Date")).toBeInTheDocument();
        expect(screen.queryByText(/^le \d/)).not.toBeInTheDocument();
        expect(screen.queryByText(/^du \d/)).not.toBeInTheDocument();
      });
    });
  });

  describe("Styling and Colors", () => {
    it("renders with green background by default", async () => {
      sessionStorage.setItem("selectedEventId", "1");
      fetchMock.mockResolvedValue({
        json: async () => [{ id: 1, title: "Event" }],
      });

      const { container } = render(<EventHeader />);

      await waitFor(() => {
        const header = container.firstChild as HTMLElement;
        expect(header).toHaveStyle({ backgroundColor: "#58A84C" });
      });
    });

    it("renders with violet background when color prop is violet", async () => {
      sessionStorage.setItem("selectedEventId", "1");
      fetchMock.mockResolvedValue({
        json: async () => [{ id: 1, title: "Event" }],
      });

      const { container } = render(<EventHeader color="violet" />);

      await waitFor(() => {
        const header = container.firstChild as HTMLElement;
        expect(header).toHaveStyle({ backgroundColor: "#8A33A6" });
      });
    });

    it("applies custom className when provided", async () => {
      sessionStorage.setItem("selectedEventId", "1");
      fetchMock.mockResolvedValue({
        json: async () => [{ id: 1, title: "Event" }],
      });

      const { container } = render(<EventHeader className="custom-class" />);

      await waitFor(() => {
        const header = container.firstChild as HTMLElement;
        expect(header).toHaveClass("custom-class");
      });
    });
  });

  describe("Menu Expansion", () => {
    it("positions at 20px from left when menu is collapsed", async () => {
      sessionStorage.setItem("selectedEventId", "1");
      fetchMock.mockResolvedValue({
        json: async () => [{ id: 1, title: "Event" }],
      });

      const { container } = render(
        <EventHeader isMenuExpanded={false} offsetFromMenu={-40} />
      );

      await waitFor(() => {
        const header = container.firstChild as HTMLElement;
        expect(header).toHaveStyle({ left: "20px" }); // 60 + (-40)
      });
    });

    it("positions at 260px from left when menu is expanded", async () => {
      sessionStorage.setItem("selectedEventId", "1");
      fetchMock.mockResolvedValue({
        json: async () => [{ id: 1, title: "Event" }],
      });

      const { container } = render(<EventHeader isMenuExpanded={true} />);

      await waitFor(() => {
        const header = container.firstChild as HTMLElement;
        expect(header).toHaveStyle({ left: "260px" });
      });
    });

    it("applies custom offsetFromMenu value", async () => {
      sessionStorage.setItem("selectedEventId", "1");
      fetchMock.mockResolvedValue({
        json: async () => [{ id: 1, title: "Event" }],
      });

      const { container } = render(
        <EventHeader isMenuExpanded={false} offsetFromMenu={20} />
      );

      await waitFor(() => {
        const header = container.firstChild as HTMLElement;
        expect(header).toHaveStyle({ left: "80px" }); // 60 + 20
      });
    });
  });

  describe("Layout and Structure", () => {
    it("renders with correct z-index for overlay", async () => {
      sessionStorage.setItem("selectedEventId", "1");
      fetchMock.mockResolvedValue({
        json: async () => [{ id: 1, title: "Event" }],
      });

      const { container } = render(<EventHeader />);

      await waitFor(() => {
        const header = container.firstChild as HTMLElement;
        expect(header).toHaveStyle({ zIndex: 2000 });
      });
    });

    it("renders as absolute positioned element", async () => {
      sessionStorage.setItem("selectedEventId", "1");
      fetchMock.mockResolvedValue({
        json: async () => [{ id: 1, title: "Event" }],
      });

      const { container } = render(<EventHeader />);

      await waitFor(() => {
        const header = container.firstChild as HTMLElement;
        expect(header).toHaveStyle({ position: "absolute", top: 0 });
      });
    });

    it("applies transition for smooth menu animation", async () => {
      sessionStorage.setItem("selectedEventId", "1");
      fetchMock.mockResolvedValue({
        json: async () => [{ id: 1, title: "Event" }],
      });

      const { container } = render(<EventHeader />);

      await waitFor(() => {
        const header = container.firstChild as HTMLElement;
        expect(header).toHaveStyle({ transition: "left 0.3s ease" });
      });
    });
  });
});
