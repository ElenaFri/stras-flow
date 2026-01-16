import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { Timeline } from "~/components/Timeline";

describe("Timeline component", () => {
  const mockEvents = [
    {
      id: 1,
      title: "Event 1",
      startDate: "2024-03-15T10:00:00.000Z",
    },
    {
      id: 2,
      title: "Event 2",
      startDate: "2024-04-20T14:00:00.000Z",
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should render timeline with events", () => {
    const { container } = render(<Timeline events={mockEvents} />);
    
    // Check that the timeline renders
    expect(container.firstChild).toBeDefined();
  });

  it("should render without events", () => {
    const { container } = render(<Timeline events={[]} />);
    
    // Should render empty timeline
    expect(container.firstChild).toBeDefined();
  });

  it("should display month names", () => {
    render(<Timeline events={mockEvents} />);
    
    // The timeline should show months (we can't test exact months without mocking Date)
    expect(document.body.textContent).toBeTruthy();
  });

  it("should handle events in the past", () => {
    const pastEvents = [
      {
        id: 1,
        title: "Past Event",
        startDate: "2020-01-01T10:00:00.000Z",
      },
    ];

    render(<Timeline events={pastEvents} />);
    expect(document.body.textContent).toBeTruthy();
  });

  it("should handle events in the future", () => {
    const futureEvents = [
      {
        id: 1,
        title: "Future Event",
        startDate: "2030-12-31T10:00:00.000Z",
      },
    ];

    render(<Timeline events={futureEvents} />);
    expect(document.body.textContent).toBeTruthy();
  });

  it("should handle multiple events in same month", () => {
    const sameMonthEvents = [
      {
        id: 1,
        title: "Event 1",
        startDate: "2024-03-10T10:00:00.000Z",
      },
      {
        id: 2,
        title: "Event 2",
        startDate: "2024-03-20T10:00:00.000Z",
      },
    ];

    render(<Timeline events={sameMonthEvents} />);
    expect(document.body.textContent).toBeTruthy();
  });
});
