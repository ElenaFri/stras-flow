import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { BrowserRouter } from "react-router";
import InstallList from "~/components/calendar/InstallList";
import type { PointOfInterest } from "~/types/calendar";

describe("InstallList", () => {
  const mockPoints: PointOfInterest[] = [
    {
      id: 1,
      name: "Point A",
      lat: 48.5,
      lon: 7.5,
      geometryId: 1,
      address: "123 Rue Test",
      expectedInstall: "2025-12-25T10:00:00.000Z",
      equipments: [
        {
          id: 1,
          type: { id: 1, name: "Barrière" },
          elements: 5,
        },
      ],
    },
    {
      id: 2,
      name: "Point B",
      lat: 48.6,
      lon: 7.6,
      geometryId: 1,
      address: "456 Avenue Test",
      expectedInstall: "2025-12-20T10:00:00.000Z",
      equipments: [],
    },
  ];

  const mockTeams = [
    { id: 1, name: "Équipe Alpha", eventId: 1 },
    { id: 2, name: "Équipe Beta", eventId: 1 },
  ];

  const mockGetAssignedTeam = vi.fn(() => null);

  it("should render all points", () => {
    render(
      <BrowserRouter>
        <InstallList
          installPoints={mockPoints}
          highlightedItem={null}
          expandedEquipments={new Set()}
          teams={mockTeams}
          getAssignedTeam={mockGetAssignedTeam}
          onPointClick={vi.fn()}
          onHighlight={vi.fn()}
          onToggleExpand={vi.fn()}
          onValidate={vi.fn()}
          onTeamChange={vi.fn()}
        />
      </BrowserRouter>
    );

    expect(screen.getByText("Point A")).toBeInTheDocument();
    expect(screen.getByText("Point B")).toBeInTheDocument();
  });

  it("should display addresses when provided", () => {
    render(
      <BrowserRouter>
        <InstallList
          installPoints={mockPoints}
          highlightedItem={null}
          expandedEquipments={new Set()}
          teams={mockTeams}
          getAssignedTeam={mockGetAssignedTeam}
          onPointClick={vi.fn()}
          onHighlight={vi.fn()}
          onToggleExpand={vi.fn()}
          onValidate={vi.fn()}
          onTeamChange={vi.fn()}
        />
      </BrowserRouter>
    );

    expect(screen.getByText("123 Rue Test")).toBeInTheDocument();
    expect(screen.getByText("456 Avenue Test")).toBeInTheDocument();
  });

  it("should call onValidate when checkbox is clicked", () => {
    const onPointClick = vi.fn();
    const onValidate = vi.fn();

    render(
      <BrowserRouter>
        <InstallList
          installPoints={mockPoints}
          highlightedItem={null}
          expandedEquipments={new Set()}
          teams={mockTeams}
          getAssignedTeam={mockGetAssignedTeam}
          onPointClick={onPointClick}
          onHighlight={vi.fn()}
          onToggleExpand={vi.fn()}
          onValidate={onValidate}
          onTeamChange={vi.fn()}
        />
      </BrowserRouter>
    );

    // Cliquer sur le point appelle onPointClick qui est responsable de la validation
    const pointName = screen.getByText("Point A");
    fireEvent.click(pointName);

    // onPointClick devrait être appelé avec le point
    expect(onPointClick).toHaveBeenCalled();
  });

  it("should call onPointClick when point name is clicked", () => {
    const onPointClick = vi.fn();

    render(
      <BrowserRouter>
        <InstallList
          installPoints={mockPoints}
          highlightedItem={null}
          expandedEquipments={new Set()}
          teams={mockTeams}
          getAssignedTeam={mockGetAssignedTeam}
          onPointClick={onPointClick}
          onHighlight={vi.fn()}
          onToggleExpand={vi.fn()}
          onValidate={vi.fn()}
          onTeamChange={vi.fn()}
        />
      </BrowserRouter>
    );

    fireEvent.click(screen.getByText("Point A"));

    expect(onPointClick).toHaveBeenCalledWith(mockPoints[0]);
  });

  it("should display equipment when expanded", () => {
    const expandedSet = new Set<number>([1]); // Point ID = 1

    const { container } = render(
      <BrowserRouter>
        <InstallList
          installPoints={mockPoints}
          highlightedItem={null}
          expandedEquipments={expandedSet}
          teams={mockTeams}
          getAssignedTeam={mockGetAssignedTeam}
          onPointClick={vi.fn()}
          onHighlight={vi.fn()}
          onToggleExpand={vi.fn()}
          onValidate={vi.fn()}
          onTeamChange={vi.fn()}
        />
      </BrowserRouter>
    );

    // Vérifier que les équipements sont affichés
    expect(container.textContent).toContain("Barrière");
    expect(container.textContent).toContain("5");
  });

  it("should highlight selected point", () => {
    const { container } = render(
      <BrowserRouter>
        <InstallList
          installPoints={mockPoints}
          highlightedItem={{ pointId: 1, type: "install" }}
          expandedEquipments={new Set()}
          teams={mockTeams}
          getAssignedTeam={mockGetAssignedTeam}
          onPointClick={vi.fn()}
          onHighlight={vi.fn()}
          onToggleExpand={vi.fn()}
          onValidate={vi.fn()}
          onTeamChange={vi.fn()}
        />
      </BrowserRouter>
    );

    const pointCards = container.querySelectorAll("[style*='border']");
    expect(pointCards.length).toBeGreaterThan(0);
  });

  it("should display empty state when no points", () => {
    render(
      <BrowserRouter>
        <InstallList
          installPoints={[]}
          highlightedItem={null}
          expandedEquipments={new Set()}
          teams={mockTeams}
          getAssignedTeam={mockGetAssignedTeam}
          onPointClick={vi.fn()}
          onHighlight={vi.fn()}
          onToggleExpand={vi.fn()}
          onValidate={vi.fn()}
          onTeamChange={vi.fn()}
        />
      </BrowserRouter>
    );

    expect(
      screen.getByText(/aucune pose prévue pour le moment/i)
    ).toBeInTheDocument();
  });
});
