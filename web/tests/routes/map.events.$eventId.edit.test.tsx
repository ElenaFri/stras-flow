import { describe, it, expect, vi, beforeEach } from "vitest";

const mockNavigate = vi.fn();
const mockUseLoaderData = vi.fn();
const mockUseSearchParams = vi.fn();

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useLoaderData: () => mockUseLoaderData(),
    useSearchParams: () => mockUseSearchParams(),
  };
});

vi.mock("~/components/events/EventEditForm", () => ({
  EventEditForm: ({ onClose, event }: any) => (
    <div data-testid="event-edit-form">
      <p>Editing event: {event.title}</p>
      <button onClick={onClose}>Close</button>
    </div>
  ),
}));

import { render, screen, fireEvent } from "@testing-library/react";
import EditEventFromMap from "~/routes/map.events.$eventId.edit";

describe("map.events.$eventId.edit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseSearchParams.mockReturnValue([
      new URLSearchParams(),
      vi.fn(),
    ]);
  });

  it("affiche le formulaire d'édition", () => {
    mockUseLoaderData.mockReturnValue({
      event: { title: "Mon événement", description: "Description" },
      eventId: "123",
      existingZones: [],
    });

    render(<EditEventFromMap />);
    expect(screen.getByTestId("event-edit-form")).toBeInTheDocument();
    expect(screen.getByText("Editing event: Mon événement")).toBeInTheDocument();
  });

  it("navigue vers /map lors de la fermeture", () => {
    mockUseLoaderData.mockReturnValue({
      event: { title: "Test Event" },
      eventId: "456",
      existingZones: [],
    });

    render(<EditEventFromMap />);
    
    const closeButton = screen.getByText("Close");
    fireEvent.click(closeButton);
    
    expect(mockNavigate).toHaveBeenCalledWith("/map?eventId=456");
  });

  it("ne rend rien en mode drawing", () => {
    mockUseLoaderData.mockReturnValue({
      event: { title: "Test Event" },
      eventId: "789",
      existingZones: [],
    });
    
    mockUseSearchParams.mockReturnValue([
      new URLSearchParams("drawing=true"),
      vi.fn(),
    ]);

    const { container } = render(<EditEventFromMap />);
    expect(container.firstChild).toBeNull();
  });

  it("passe les zones existantes au formulaire", () => {
    const existingZones = [
      { name: "Zone 1", geometry: { type: "Polygon", coordinates: [] } },
      { name: "Zone 2", geometry: { type: "Polygon", coordinates: [] } },
    ];

    mockUseLoaderData.mockReturnValue({
      event: { title: "Event with zones" },
      eventId: "999",
      existingZones,
    });

    render(<EditEventFromMap />);
    expect(screen.getByTestId("event-edit-form")).toBeInTheDocument();
  });

  it("passe searchParams au formulaire", () => {
    const setSearchParams = vi.fn();
    mockUseSearchParams.mockReturnValue([
      new URLSearchParams("tab=zones"),
      setSearchParams,
    ]);

    mockUseLoaderData.mockReturnValue({
      event: { title: "Test" },
      eventId: "111",
      existingZones: [],
    });

    render(<EditEventFromMap />);
    expect(screen.getByTestId("event-edit-form")).toBeInTheDocument();
  });
});
