import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { EventEditForm } from "~/components/events/EventEditForm";

const mockNavigate = vi.fn();
const mockOnClose = vi.fn();
const mockOnZonesUpdate = vi.fn();

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    Form: ({ children, ...props }: any) => <form {...props}>{children}</form>,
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
  DraggableModal: ({ children, isOpen, onClose, title }: any) =>
    isOpen ? (
      <div data-testid="draggable-modal">
        <h2>{title}</h2>
        <button onClick={onClose} data-testid="close-button">
          Close
        </button>
        {children}
      </div>
    ) : null,
}));

vi.mock("~/utils/toast", () => ({
  toast: {
    warning: vi.fn(),
    error: vi.fn(),
    success: vi.fn(),
  },
}));

describe("EventEditForm", () => {
  const mockEvent = {
    id: "1",
    title: "Test Event",
    description: "Test Description",
    startDate: "2024-01-15",
    endDate: "2024-01-20",
  };

  const mockExistingZones = [
    {
      name: "Zone 1",
      type: "ZONE",
      geometry: {
        type: "Polygon" as const,
        coordinates: [
          [
            [7.7333, 48.5833],
            [7.7343, 48.5843],
            [7.7353, 48.5853],
            [7.7333, 48.5833],
          ],
        ],
      },
      color: "#8A33A6",
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("affiche le formulaire d'édition", () => {
    const searchParams = new URLSearchParams();
    render(
      <EventEditForm
        event={mockEvent}
        eventId="1"
        existingZones={[]}
        searchParams={searchParams}
        onClose={mockOnClose}
        onZonesUpdate={mockOnZonesUpdate}
      />
    );

    expect(screen.getByText("Modifier l'événement")).toBeInTheDocument();
  });

  it("affiche les données de l'événement", () => {
    const searchParams = new URLSearchParams();
    render(
      <EventEditForm
        event={mockEvent}
        eventId="1"
        existingZones={[]}
        searchParams={searchParams}
        onClose={mockOnClose}
        onZonesUpdate={mockOnZonesUpdate}
      />
    );

    const nameInput = screen.getByDisplayValue("Test Event");
    expect(nameInput).toBeInTheDocument();

    const descriptionInput = screen.getByDisplayValue("Test Description");
    expect(descriptionInput).toBeInTheDocument();
  });

  it("affiche les zones existantes", () => {
    const searchParams = new URLSearchParams();
    render(
      <EventEditForm
        event={mockEvent}
        eventId="1"
        existingZones={mockExistingZones}
        searchParams={searchParams}
        onClose={mockOnClose}
        onZonesUpdate={mockOnZonesUpdate}
      />
    );

    expect(screen.getByText(/Zone 1/)).toBeInTheDocument();
    expect(screen.getByText(/ZONE/)).toBeInTheDocument();
  });

  it("affiche le bouton pour ajouter une géométrie", () => {
    const searchParams = new URLSearchParams();
    render(
      <EventEditForm
        event={mockEvent}
        eventId="1"
        existingZones={[]}
        searchParams={searchParams}
        onClose={mockOnClose}
        onZonesUpdate={mockOnZonesUpdate}
      />
    );

    const addButton = screen.getByText("+ Ajouter une géométrie");
    expect(addButton).toBeInTheDocument();
  });

  it("affiche le formulaire d'ajout de zone après clic", () => {
    const searchParams = new URLSearchParams();
    render(
      <EventEditForm
        event={mockEvent}
        eventId="1"
        existingZones={[]}
        searchParams={searchParams}
        onClose={mockOnClose}
        onZonesUpdate={mockOnZonesUpdate}
      />
    );

    const addButton = screen.getByText("+ Ajouter une géométrie");
    fireEvent.click(addButton);

    expect(screen.getByText("Nom *")).toBeInTheDocument();
    expect(screen.getByText("Type *")).toBeInTheDocument();
  });

  it("ne s'affiche pas en mode dessin", () => {
    const searchParams = new URLSearchParams();
    searchParams.set("drawing", "true");

    const { container } = render(
      <EventEditForm
        event={mockEvent}
        eventId="1"
        existingZones={[]}
        searchParams={searchParams}
        onClose={mockOnClose}
        onZonesUpdate={mockOnZonesUpdate}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it("appelle onClose lors du clic sur fermer", () => {
    const searchParams = new URLSearchParams();
    render(
      <EventEditForm
        event={mockEvent}
        eventId="1"
        existingZones={[]}
        searchParams={searchParams}
        onClose={mockOnClose}
        onZonesUpdate={mockOnZonesUpdate}
      />
    );

    const closeButton = screen.getByTestId("close-button");
    fireEvent.click(closeButton);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it("gère les nouvelles zones depuis searchParams", () => {
    const newZones = [
      {
        name: "New Zone",
        type: "ZONE",
        geometry: {
          type: "Polygon",
          coordinates: [
            [
              [7.7, 48.5],
              [7.8, 48.6],
              [7.7, 48.5],
            ],
          ],
        },
        color: "#FF0000",
      },
    ];

    const searchParams = new URLSearchParams();
    searchParams.set("securityZones", JSON.stringify(newZones));

    render(
      <EventEditForm
        event={mockEvent}
        eventId="1"
        existingZones={mockExistingZones}
        searchParams={searchParams}
        onClose={mockOnClose}
        onZonesUpdate={mockOnZonesUpdate}
      />
    );

    expect(screen.getByText(/Zone 1/)).toBeInTheDocument();
    expect(screen.getByText(/New Zone/)).toBeInTheDocument();
  });

  it("permet de sélectionner le type de zone", () => {
    const searchParams = new URLSearchParams();
    render(
      <EventEditForm
        event={mockEvent}
        eventId="1"
        existingZones={[]}
        searchParams={searchParams}
        onClose={mockOnClose}
        onZonesUpdate={mockOnZonesUpdate}
      />
    );

    fireEvent.click(screen.getByText("+ Ajouter une géométrie"));

    const typeSelect = screen.getByRole("combobox");
    expect(typeSelect).toBeInTheDocument();

    fireEvent.change(typeSelect, { target: { value: "PARCOURS" } });
    expect(typeSelect).toHaveValue("PARCOURS");
  });

  it("affiche les champs supplémentaires pour un parcours", () => {
    const searchParams = new URLSearchParams();
    render(
      <EventEditForm
        event={mockEvent}
        eventId="1"
        existingZones={[]}
        searchParams={searchParams}
        onClose={mockOnClose}
        onZonesUpdate={mockOnZonesUpdate}
      />
    );

    fireEvent.click(screen.getByText("+ Ajouter une géométrie"));

    const typeSelect = screen.getByRole("combobox");
    fireEvent.change(typeSelect, { target: { value: "PARCOURS" } });

    expect(screen.getByText(/Date et heure de début/)).toBeInTheDocument();
    expect(screen.getByText(/Vitesse du plus rapide/)).toBeInTheDocument();
    expect(screen.getByText(/Vitesse du plus lent/)).toBeInTheDocument();
  });

  it("contient un champ de nom d'événement requis", () => {
    const searchParams = new URLSearchParams();
    render(
      <EventEditForm
        event={mockEvent}
        eventId="1"
        existingZones={[]}
        searchParams={searchParams}
        onClose={mockOnClose}
        onZonesUpdate={mockOnZonesUpdate}
      />
    );

    const nameInput = screen.getByDisplayValue("Test Event");
    expect(nameInput).toHaveAttribute("required");
  });

  it("affiche les calendriers de dates", () => {
    const searchParams = new URLSearchParams();
    render(
      <EventEditForm
        event={mockEvent}
        eventId="1"
        existingZones={[]}
        searchParams={searchParams}
        onClose={mockOnClose}
        onZonesUpdate={mockOnZonesUpdate}
      />
    );

    const calendars = screen.getAllByTestId("date-calendar");
    expect(calendars).toHaveLength(2);
  });

  it("affiche le bouton de soumission", () => {
    const searchParams = new URLSearchParams();
    render(
      <EventEditForm
        event={mockEvent}
        eventId="1"
        existingZones={[]}
        searchParams={searchParams}
        onClose={mockOnClose}
        onZonesUpdate={mockOnZonesUpdate}
      />
    );

    const submitButton = screen.getByText("Enregistrer les modifications");
    expect(submitButton).toBeInTheDocument();
    expect(submitButton).toHaveAttribute("type", "submit");
  });
});
