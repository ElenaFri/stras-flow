import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { EventsPanel } from "~/components/projectSelection/EventsPanel";

// Mock DeadlinesPanel component
vi.mock("~/components/map/DeadlinesPanel", () => ({
  DeadlinesPanel: ({ events }: { events: any[] }) => (
    <div data-testid="deadlines-panel">
      Deadlines Panel ({events.length} events)
    </div>
  ),
}));

// Mock lucide-react icons
vi.mock("lucide-react", () => ({
  Plus: () => <span data-testid="plus-icon">+</span>,
  Pencil: () => <span data-testid="pencil-icon">✏️</span>,
  Trash2: () => <span data-testid="trash-icon">🗑️</span>,
}));

describe("EventsPanel", () => {
  const mockEvents = [
    {
      id: 1,
      title: "Événement 1",
      description: "Description de l'événement 1",
      startDate: "2024-01-01",
      endDate: "2024-01-10",
    },
    {
      id: 2,
      title: "Événement 2",
      description: "Description de l'événement 2",
      startDate: "2024-02-01",
      endDate: "2024-02-10",
    },
    {
      id: 3,
      title: "Événement 3",
      description: "",
      startDate: "2024-03-01",
      endDate: "2024-03-10",
    },
  ];

  const mockHandlers = {
    onHoverEnter: vi.fn(),
    onEventChange: vi.fn(),
    onSelectEvent: vi.fn(),
    onAddEvent: vi.fn(),
    onEditEvent: vi.fn(),
    onDeleteEvent: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Rendering", () => {
    it("renders the panel with title", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      expect(screen.getByText("Événements")).toBeInTheDocument();
    });

    it("renders the instruction text", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      expect(
        screen.getByText("Sur quel événement allez-vous travailler ?")
      ).toBeInTheDocument();
    });

    it("renders add event button", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const addButton = screen.getByTitle("Ajouter un événement");
      expect(addButton).toBeInTheDocument();
      expect(screen.getByTestId("plus-icon")).toBeInTheDocument();
    });

    it("renders edit event button", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const editButton = screen.getByTitle("Modifier l'événement sélectionné");
      expect(editButton).toBeInTheDocument();
      expect(screen.getByTestId("pencil-icon")).toBeInTheDocument();
    });

    it("renders delete event button", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const deleteButton = screen.getByTitle("Supprimer l'événement sélectionné");
      expect(deleteButton).toBeInTheDocument();
      expect(screen.getByTestId("trash-icon")).toBeInTheDocument();
    });

    it("renders event selector dropdown", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      expect(screen.getByText("Événement")).toBeInTheDocument();
      expect(screen.getByRole("combobox")).toBeInTheDocument();
    });

    it("renders access event button", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      expect(screen.getByText("Accéder à l'événement")).toBeInTheDocument();
    });

    it("renders DeadlinesPanel component", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      expect(screen.getByTestId("deadlines-panel")).toBeInTheDocument();
      expect(screen.getByText(/3 events/)).toBeInTheDocument();
    });
  });

  describe("Event Selector", () => {
    it("displays all events in dropdown", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const select = screen.getByRole("combobox");
      const options = Array.from(select.querySelectorAll("option"));

      expect(options).toHaveLength(4); // "Sélectionner" + 3 events
      expect(options[0].textContent).toBe("Sélectionner");
      expect(options[1].textContent).toBe("Événement 1");
      expect(options[2].textContent).toBe("Événement 2");
      expect(options[3].textContent).toBe("Événement 3");
    });

    it("shows selected event in dropdown", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={mockEvents[1]}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const select = screen.getByRole("combobox") as HTMLSelectElement;
      expect(select.value).toBe("2");
    });

    it("shows empty value when no event selected", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const select = screen.getByRole("combobox") as HTMLSelectElement;
      expect(select.value).toBe("");
    });

    it("calls onEventChange when event is selected", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const select = screen.getByRole("combobox");
      fireEvent.change(select, { target: { value: "1" } });

      expect(mockHandlers.onEventChange).toHaveBeenCalledTimes(1);
    });
  });

  describe("Event Description", () => {
    it("displays description when event has one", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={mockEvents[0]}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      expect(screen.getByText("Description")).toBeInTheDocument();
      expect(
        screen.getByText("Description de l'événement 1")
      ).toBeInTheDocument();
    });

    it("hides description section when event has no description", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={mockEvents[2]}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      expect(screen.queryByText("Description")).not.toBeInTheDocument();
    });

    it("hides description section when no event selected", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      expect(screen.queryByText("Description")).not.toBeInTheDocument();
    });
  });

  describe("Button States - No Selection", () => {
    it("disables edit button when no event selected", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const editButton = screen.getByTitle("Modifier l'événement sélectionné");
      expect(editButton).toBeDisabled();
    });

    it("disables delete button when no event selected", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const deleteButton = screen.getByTitle("Supprimer l'événement sélectionné");
      expect(deleteButton).toBeDisabled();
    });

    it("disables access event button when no event selected", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const accessButton = screen.getByText("Accéder à l'événement");
      expect(accessButton).toBeDisabled();
    });

    it("add button is always enabled", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const addButton = screen.getByTitle("Ajouter un événement");
      expect(addButton).not.toBeDisabled();
    });
  });

  describe("Button States - With Selection", () => {
    it("enables edit button when event selected", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={mockEvents[0]}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const editButton = screen.getByTitle("Modifier l'événement sélectionné");
      expect(editButton).not.toBeDisabled();
    });

    it("enables delete button when event selected", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={mockEvents[0]}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const deleteButton = screen.getByTitle("Supprimer l'événement sélectionné");
      expect(deleteButton).not.toBeDisabled();
    });

    it("enables access event button when event selected", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={mockEvents[0]}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const accessButton = screen.getByText("Accéder à l'événement");
      expect(accessButton).not.toBeDisabled();
    });
  });

  describe("Button Click Handlers", () => {
    it("calls onAddEvent when add button clicked", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const addButton = screen.getByTitle("Ajouter un événement");
      fireEvent.click(addButton);

      expect(mockHandlers.onAddEvent).toHaveBeenCalledTimes(1);
    });

    it("calls onEditEvent when edit button clicked", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={mockEvents[0]}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const editButton = screen.getByTitle("Modifier l'événement sélectionné");
      fireEvent.click(editButton);

      expect(mockHandlers.onEditEvent).toHaveBeenCalledTimes(1);
    });

    it("calls onDeleteEvent when delete button clicked", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={mockEvents[0]}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const deleteButton = screen.getByTitle("Supprimer l'événement sélectionné");
      fireEvent.click(deleteButton);

      expect(mockHandlers.onDeleteEvent).toHaveBeenCalledTimes(1);
    });

    it("calls onSelectEvent when access button clicked", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={mockEvents[0]}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const accessButton = screen.getByText("Accéder à l'événement");
      fireEvent.click(accessButton);

      expect(mockHandlers.onSelectEvent).toHaveBeenCalledTimes(1);
    });
  });

  describe("Hover Interaction", () => {
    it("calls onHoverEnter when panel is hovered", () => {
      const { container } = render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const panel = container.firstChild as HTMLElement;
      fireEvent.mouseEnter(panel);

      expect(mockHandlers.onHoverEnter).toHaveBeenCalledTimes(1);
    });

    it("applies full opacity when events panel is hovered", () => {
      const { container } = render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const panel = container.firstChild as HTMLElement;
      expect(panel.style.opacity).toBe("1");
    });

    it("applies reduced opacity when users panel is hovered", () => {
      const { container } = render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="users"
          {...mockHandlers}
        />
      );

      const panel = container.firstChild as HTMLElement;
      expect(panel.style.opacity).toBe("0.5");
    });
  });

  describe("Empty Events List", () => {
    it("renders dropdown with only default option when no events", () => {
      render(
        <EventsPanel
          events={[]}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const select = screen.getByRole("combobox");
      const options = Array.from(select.querySelectorAll("option"));

      expect(options).toHaveLength(1);
      expect(options[0].textContent).toBe("Sélectionner");
    });

    it("passes empty events array to DeadlinesPanel", () => {
      render(
        <EventsPanel
          events={[]}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      expect(screen.getByText(/0 events/)).toBeInTheDocument();
    });
  });

  describe("Button Styling", () => {
    it("applies enabled styling to edit button when event selected", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={mockEvents[0]}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const editButton = screen.getByTitle("Modifier l'événement sélectionné");
      expect(editButton).toHaveStyle({ backgroundColor: "#58A84C" });
      expect(editButton).toHaveStyle({ opacity: 1 });
    });

    it("applies disabled styling to edit button when no event selected", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const editButton = screen.getByTitle("Modifier l'événement sélectionné");
      expect(editButton).toHaveStyle({ backgroundColor: "#ccc" });
      expect(editButton).toHaveStyle({ opacity: 0.6 });
    });

    it("applies enabled styling to delete button when event selected", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={mockEvents[0]}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const deleteButton = screen.getByTitle("Supprimer l'événement sélectionné");
      expect(deleteButton).toHaveStyle({ backgroundColor: "#E74C3C" });
      expect(deleteButton).toHaveStyle({ opacity: 1 });
    });

    it("applies disabled styling to delete button when no event selected", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const deleteButton = screen.getByTitle("Supprimer l'événement sélectionné");
      expect(deleteButton).toHaveStyle({ backgroundColor: "#ccc" });
      expect(deleteButton).toHaveStyle({ opacity: 0.6 });
    });

    it("applies correct styling to add button", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const addButton = screen.getByTitle("Ajouter un événement");
      expect(addButton).toHaveStyle({ backgroundColor: "#D8B51E" });
    });

    it("applies enabled styling to access button when event selected", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={mockEvents[0]}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const accessButton = screen.getByText("Accéder à l'événement");
      expect(accessButton).toHaveStyle({ background: "#8A33A6" });
    });

    it("applies disabled styling to access button when no event selected", () => {
      render(
        <EventsPanel
          events={mockEvents}
          selectedEvent={null}
          hoveredPanel="events"
          {...mockHandlers}
        />
      );

      const accessButton = screen.getByText("Accéder à l'événement");
      expect(accessButton).toHaveStyle({ background: "#ccc" });
    });
  });
});
