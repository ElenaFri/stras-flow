import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { EventSelector } from "~/components/map/EventSelector";

const mockEvents = [
  { id: 1, title: "Marché de Noël", startDate: "2025-12-25", endDate: "2025-12-26" },
  { id: 2, title: "Marathon", startDate: "2025-10-15", endDate: "2025-10-16" },
  { id: 3, title: "Fête de la Musique", startDate: "2025-06-21", endDate: "2025-06-22" },
];

describe("EventSelector", () => {
  it("should render select element", () => {
    render(
      <EventSelector
        events={mockEvents}
        selectedEventId={null}
        onEventChange={vi.fn()}
      />
    );

    const select = screen.getByRole("combobox");
    expect(select).toBeDefined();
  });

  it("should render all events as options", () => {
    render(
      <EventSelector
        events={mockEvents}
        selectedEventId={null}
        onEventChange={vi.fn()}
      />
    );

    expect(screen.getByText("Marché de Noël")).toBeDefined();
    expect(screen.getByText("Marathon")).toBeDefined();
    expect(screen.getByText("Fête de la Musique")).toBeDefined();
  });

  it("should render default option", () => {
    render(
      <EventSelector
        events={mockEvents}
        selectedEventId={null}
        onEventChange={vi.fn()}
      />
    );

    expect(screen.getByText("Tous les événements")).toBeDefined();
  });

  it("should render with no events", () => {
    render(
      <EventSelector
        events={[]}
        selectedEventId={null}
        onEventChange={vi.fn()}
      />
    );

    const select = screen.getByRole("combobox");
    expect(select).toBeDefined();
  });

  it("should handle null selectedEventId", () => {
    const { container } = render(
      <EventSelector
        events={mockEvents}
        selectedEventId={null}
        onEventChange={vi.fn()}
      />
    );

    const select = container.querySelector("select") as HTMLSelectElement;
    expect(select.value).toBe("");
  });
});
