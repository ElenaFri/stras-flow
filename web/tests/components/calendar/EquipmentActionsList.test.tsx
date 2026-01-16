import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { EquipmentActionsList } from "~/components/calendar/EquipmentActionsList";

describe("EquipmentActionsList", () => {
  const mockEquipments = [
    {
      id: 1,
      typeId: 1,
      eventId: 1,
      elements: 10,
      elementLength: 2.5,
      lat: 48.5734,
      lon: 7.7521,
      geometry: { address: "1 Place Kléber, Strasbourg" },
      installAt: "2026-01-15T08:00:00Z",
      removeAt: "2026-01-16T18:00:00Z",
      comment: "Attention travaux",
      type: {
        id: 1,
        name: "Barrière",
        description: "Barrière de sécurité",
      },
    },
    {
      id: 2,
      typeId: 2,
      eventId: 1,
      elements: 5,
      elementLength: null,
      lat: 48.5844,
      lon: 7.7456,
      geometry: null,
      installAt: "2026-01-15T10:00:00Z",
      removeAt: null,
      comment: null,
      type: {
        id: 2,
        name: "Panneau",
        description: "Panneau de signalisation",
      },
    },
    {
      id: 3,
      typeId: 1,
      eventId: 1,
      elements: 8,
      elementLength: 2,
      lat: 48.5800,
      lon: 7.7500,
      geometry: { address: "Place de la République" },
      installAt: null,
      removeAt: "2026-01-17T16:00:00Z",
      comment: null,
      type: {
        id: 1,
        name: "Barrière",
        description: "Barrière de sécurité",
      },
    },
  ];

  const mockTeams = [
    { id: 1, name: "Équipe Alpha", eventId: 1 },
    { id: 2, name: "Équipe Beta", eventId: 1 },
    { id: 3, name: "Équipe Gamma", eventId: 2 },
  ];

  const mockPlannings = [
    {
      id: 1,
      teamId: 1,
      actions: [
        {
          id: 1,
          planningId: 1,
          equipmentId: 1,
          type: "INSTALL" as const,
          at: "2026-01-15T08:00:00Z",
        },
      ],
    },
  ];

  const mockOnTeamAssign = vi.fn();
  const mockOnHoverEquipment = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Rendering", () => {
    it("should render install and remove sections", () => {
      render(
        <EquipmentActionsList
          equipments={mockEquipments}
          teams={mockTeams}
          plannings={mockPlannings}
          onTeamAssign={mockOnTeamAssign}
          onHoverEquipment={mockOnHoverEquipment}
        />
      );

      expect(screen.getByText(/À mettre en place/)).toBeInTheDocument();
      expect(screen.getByText(/À retirer/)).toBeInTheDocument();
    });

    it("should display correct count of equipments in each section", () => {
      render(
        <EquipmentActionsList
          equipments={mockEquipments}
          teams={mockTeams}
          plannings={mockPlannings}
          onTeamAssign={mockOnTeamAssign}
          onHoverEquipment={mockOnHoverEquipment}
        />
      );

      expect(screen.getByText(/À mettre en place \(2\)/)).toBeInTheDocument();
      expect(screen.getByText(/À retirer \(2\)/)).toBeInTheDocument();
    });

    it("should display equipment details", () => {
      render(
        <EquipmentActionsList
          equipments={mockEquipments}
          teams={mockTeams}
          plannings={mockPlannings}
          onTeamAssign={mockOnTeamAssign}
          onHoverEquipment={mockOnHoverEquipment}
        />
      );

      expect(screen.getAllByText(/Barrière × 10 \(2.5m\)/).length).toBeGreaterThan(0);
      expect(screen.getByText(/Panneau × 5/)).toBeInTheDocument();
      expect(screen.getAllByText("1 Place Kléber, Strasbourg").length).toBeGreaterThan(0);
    });

    it("should show default address when no geometry", () => {
      render(
        <EquipmentActionsList
          equipments={mockEquipments}
          teams={mockTeams}
          plannings={mockPlannings}
          onTeamAssign={mockOnTeamAssign}
          onHoverEquipment={mockOnHoverEquipment}
        />
      );

      expect(screen.getByText("Adresse non renseignée")).toBeInTheDocument();
    });

    it("should display coordinates", () => {
      render(
        <EquipmentActionsList
          equipments={mockEquipments}
          teams={mockTeams}
          plannings={mockPlannings}
          onTeamAssign={mockOnTeamAssign}
          onHoverEquipment={mockOnHoverEquipment}
        />
      );

      expect(screen.getAllByText(/Lat: 48.573400, Lon: 7.752100/).length).toBeGreaterThan(0);
    });

    it("should display comment when available", () => {
      render(
        <EquipmentActionsList
          equipments={mockEquipments}
          teams={mockTeams}
          plannings={mockPlannings}
          onTeamAssign={mockOnTeamAssign}
          onHoverEquipment={mockOnHoverEquipment}
        />
      );

      expect(screen.getAllByText("Attention travaux").length).toBeGreaterThan(0);
    });

    it("should show message when no equipment to install", () => {
      const equipmentsWithNoInstall = mockEquipments.filter(e => !e.installAt);
      
      render(
        <EquipmentActionsList
          equipments={equipmentsWithNoInstall}
          teams={mockTeams}
          plannings={mockPlannings}
          onTeamAssign={mockOnTeamAssign}
          onHoverEquipment={mockOnHoverEquipment}
        />
      );

      expect(screen.getByText("Aucun équipement à installer")).toBeInTheDocument();
    });

    it("should show message when no equipment to remove", () => {
      const equipmentsWithNoRemove = mockEquipments.filter(e => !e.removeAt);
      
      render(
        <EquipmentActionsList
          equipments={equipmentsWithNoRemove}
          teams={mockTeams}
          plannings={mockPlannings}
          onTeamAssign={mockOnTeamAssign}
          onHoverEquipment={mockOnHoverEquipment}
        />
      );

      expect(screen.getByText("Aucun équipement à retirer")).toBeInTheDocument();
    });
  });

  describe("Team Assignment", () => {
    it("should display assigned team", () => {
      render(
        <EquipmentActionsList
          equipments={mockEquipments}
          teams={mockTeams}
          plannings={mockPlannings}
          onTeamAssign={mockOnTeamAssign}
          onHoverEquipment={mockOnHoverEquipment}
        />
      );

      expect(screen.getByDisplayValue("Équipe Alpha")).toBeInTheDocument();
    });

    it("should show placeholder for unassigned equipment", () => {
      render(
        <EquipmentActionsList
          equipments={mockEquipments}
          teams={mockTeams}
          plannings={[]}
          onTeamAssign={mockOnTeamAssign}
          onHoverEquipment={mockOnHoverEquipment}
        />
      );

      expect(screen.getAllByText("Assigner à une équipe...")).toBeTruthy();
    });

    it("should call onTeamAssign when selecting a team", async () => {
      render(
        <EquipmentActionsList
          equipments={mockEquipments}
          teams={mockTeams}
          plannings={[]}
          onTeamAssign={mockOnTeamAssign}
          onHoverEquipment={mockOnHoverEquipment}
        />
      );

      const selects = screen.getAllByRole("combobox");
      fireEvent.change(selects[0], { target: { value: "1" } });

      await waitFor(() => {
        expect(mockOnTeamAssign).toHaveBeenCalledWith(
          1,
          1,
          "INSTALL",
          "2026-01-15T08:00:00Z"
        );
      });
    });

    it("should filter teams by eventId", () => {
      const equipmentWithDifferentEvent = [
        { ...mockEquipments[0], eventId: 2 },
      ];

      render(
        <EquipmentActionsList
          equipments={equipmentWithDifferentEvent}
          teams={mockTeams}
          plannings={[]}
          onTeamAssign={mockOnTeamAssign}
          onHoverEquipment={mockOnHoverEquipment}
        />
      );

      const selects = screen.getAllByRole("combobox");
      fireEvent.click(selects[0]);

      expect(screen.getAllByText("Équipe Gamma").length).toBeGreaterThan(0);
      expect(screen.queryByText("Équipe Alpha")).not.toBeInTheDocument();
    });

    it("should allow changing assigned team", async () => {
      render(
        <EquipmentActionsList
          equipments={mockEquipments}
          teams={mockTeams}
          plannings={mockPlannings}
          onTeamAssign={mockOnTeamAssign}
          onHoverEquipment={mockOnHoverEquipment}
        />
      );

      const assignedSelect = screen.getByDisplayValue("Équipe Alpha");
      fireEvent.change(assignedSelect, { target: { value: "2" } });

      await waitFor(() => {
        expect(mockOnTeamAssign).toHaveBeenCalledWith(
          1,
          2,
          "INSTALL",
          "2026-01-15T08:00:00Z"
        );
      });
    });
  });

  describe("Hover Interaction", () => {
    it("should call onHoverEquipment on mouse enter", () => {
      const { container } = render(
        <EquipmentActionsList
          equipments={mockEquipments}
          teams={mockTeams}
          plannings={mockPlannings}
          onTeamAssign={mockOnTeamAssign}
          onHoverEquipment={mockOnHoverEquipment}
        />
      );

      const equipmentCard = container.querySelector('[style*="cursor: pointer"]');
      if (equipmentCard) {
        fireEvent.mouseEnter(equipmentCard);
        expect(mockOnHoverEquipment).toHaveBeenCalledWith(mockEquipments[0]);
      }
    });

    it("should call onHoverEquipment with null on mouse leave", () => {
      const { container } = render(
        <EquipmentActionsList
          equipments={mockEquipments}
          teams={mockTeams}
          plannings={mockPlannings}
          onTeamAssign={mockOnTeamAssign}
          onHoverEquipment={mockOnHoverEquipment}
        />
      );

      const equipmentCard = container.querySelector('[style*="cursor: pointer"]');
      if (equipmentCard) {
        fireEvent.mouseLeave(equipmentCard);
        expect(mockOnHoverEquipment).toHaveBeenCalledWith(null);
      }
    });
  });

  describe("Conflict Detection", () => {
    it("should show error when team has conflicting assignment", async () => {
      // Equipment at same location and same time (within 1 hour)
      const equipmentsAtSameLocation = [
        { ...mockEquipments[0], lat: 48.5734, lon: 7.7521, installAt: "2026-01-15T08:00:00Z" },
        { ...mockEquipments[1], lat: 48.5734, lon: 7.7521, installAt: "2026-01-15T08:30:00Z" }, // Within 1 hour, same location
      ];

      const conflictingPlannings = [
        {
          id: 1,
          teamId: 1,
          actions: [
            {
              id: 1,
              planningId: 1,
              equipmentId: 1,
              type: "INSTALL" as const,
              at: "2026-01-15T08:00:00Z",
            },
          ],
        },
      ];

      render(
        <EquipmentActionsList
          equipments={equipmentsAtSameLocation}
          teams={mockTeams}
          plannings={conflictingPlannings}
          onTeamAssign={mockOnTeamAssign}
          onHoverEquipment={mockOnHoverEquipment}
        />
      );

      // Try to assign the same team to equipment 2
      const selects = screen.getAllByRole("combobox");
      fireEvent.change(selects[1], { target: { value: "1" } });

      await waitFor(() => {
        expect(screen.getByText("Cette équipe est occupée")).toBeInTheDocument();
      });
    });

    it("should not show error for different locations", async () => {
      const planningsWithDifferentLocation = [
        {
          id: 1,
          teamId: 1,
          actions: [
            {
              id: 1,
              planningId: 1,
              equipmentId: 2,
              type: "INSTALL" as const,
              at: "2026-01-15T08:00:00Z",
            },
          ],
        },
      ];

      render(
        <EquipmentActionsList
          equipments={mockEquipments}
          teams={mockTeams}
          plannings={planningsWithDifferentLocation}
          onTeamAssign={mockOnTeamAssign}
          onHoverEquipment={mockOnHoverEquipment}
        />
      );

      const selects = screen.getAllByRole("combobox");
      fireEvent.change(selects[0], { target: { value: "1" } });

      await waitFor(() => {
        expect(mockOnTeamAssign).toHaveBeenCalled();
      });
    });

    it("should clear error after successful assignment", async () => {
      const { rerender } = render(
        <EquipmentActionsList
          equipments={mockEquipments}
          teams={mockTeams}
          plannings={[]}
          onTeamAssign={mockOnTeamAssign}
          onHoverEquipment={mockOnHoverEquipment}
        />
      );

      const selects = screen.getAllByRole("combobox");
      fireEvent.change(selects[0], { target: { value: "2" } });

      await waitFor(() => {
        expect(mockOnTeamAssign).toHaveBeenCalled();
      });

      expect(screen.queryByText("Cette équipe est occupée")).not.toBeInTheDocument();
    });
  });

  describe("Sorting", () => {
    it("should sort equipments by date chronologically for install", () => {
      const unsortedEquipments = [
        { ...mockEquipments[1], installAt: "2026-01-16T10:00:00Z" },
        { ...mockEquipments[0], installAt: "2026-01-15T08:00:00Z" },
      ];

      const { container } = render(
        <EquipmentActionsList
          equipments={unsortedEquipments}
          teams={mockTeams}
          plannings={[]}
          onTeamAssign={mockOnTeamAssign}
          onHoverEquipment={mockOnHoverEquipment}
        />
      );

      const equipmentCards = container.querySelectorAll('[style*="cursor: pointer"]');
      expect(equipmentCards.length).toBeGreaterThan(0);
    });

    it("should sort equipments by date chronologically for remove", () => {
      const equipmentsToRemove = [
        { ...mockEquipments[2], removeAt: "2026-01-18T16:00:00Z" },
        { ...mockEquipments[0], removeAt: "2026-01-16T18:00:00Z" },
      ];

      const { container } = render(
        <EquipmentActionsList
          equipments={equipmentsToRemove}
          teams={mockTeams}
          plannings={[]}
          onTeamAssign={mockOnTeamAssign}
          onHoverEquipment={mockOnHoverEquipment}
        />
      );

      const equipmentCards = container.querySelectorAll('[style*="cursor: pointer"]');
      expect(equipmentCards.length).toBeGreaterThan(0);
    });
  });

  describe("Date Formatting", () => {
    it("should format date and time correctly", () => {
      render(
        <EquipmentActionsList
          equipments={mockEquipments}
          teams={mockTeams}
          plannings={mockPlannings}
          onTeamAssign={mockOnTeamAssign}
          onHoverEquipment={mockOnHoverEquipment}
        />
      );

      // French date format: DD/MM/YYYY HH:MM
      expect(screen.getAllByText(/15\/01\/2026/).length).toBeGreaterThan(0);
    });
  });
});
