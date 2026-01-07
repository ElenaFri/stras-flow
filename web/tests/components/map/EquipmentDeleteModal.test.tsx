import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { EquipmentDeleteModal } from "~/components/map/EquipmentDeleteModal";
import type { BackendEquipment, FrontendEquipmentType } from "~/components/map/types";

// Mock React Router
vi.mock("react-router", () => ({
  Form: ({ children, ...props }: any) => <form {...props}>{children}</form>,
}));

// Mock DraggableModal
vi.mock("~/components/common/DraggableModal", () => ({
  DraggableModal: ({ children, title, isOpen, onClose }: any) => (
    <div data-testid="draggable-modal" data-open={isOpen}>
      <div data-testid="modal-title">{title}</div>
      <button onClick={(e) => { e.stopPropagation(); onClose(); }} data-testid="modal-close">Close</button>
      {children}
    </div>
  ),
}));

describe("EquipmentDeleteModal", () => {
  const mockEquipment: BackendEquipment = {
    id: 1,
    typeId: 10,
    pointId: 5,
    elements: 15,
    elementLength: 2.5,
  };

  const mockEquipmentType: FrontendEquipmentType = {
    id: 10,
    label: "Barrière de sécurité",
    icon: "barrier",
  };

  const mockOnClose = vi.fn();

  beforeEach(() => {
    mockOnClose.mockClear();
  });

  it("should render with equipment details", () => {
    render(
      <EquipmentDeleteModal
        equipment={mockEquipment}
        equipmentType={mockEquipmentType}
        poiName="Test POI"
        onClose={mockOnClose}
      />
    );

    expect(screen.getByText("Supprimer l'équipement")).toBeInTheDocument();
    expect(screen.getByText("Barrière de sécurité")).toBeInTheDocument();
    expect(screen.getByText("Test POI")).toBeInTheDocument();
    expect(screen.getByText("15")).toBeInTheDocument();
    expect(screen.getByText("2.5m")).toBeInTheDocument();
  });

  it("should display warning message", () => {
    render(
      <EquipmentDeleteModal
        equipment={mockEquipment}
        equipmentType={mockEquipmentType}
        poiName="Test POI"
        onClose={mockOnClose}
      />
    );

    expect(
      screen.getByText(/Êtes-vous sûr de vouloir supprimer cet équipement/)
    ).toBeInTheDocument();
    expect(screen.getByText(/irréversible/)).toBeInTheDocument();
  });

  it("should render without equipmentType", () => {
    render(
      <EquipmentDeleteModal
        equipment={mockEquipment}
        equipmentType={undefined}
        poiName="Test POI"
        onClose={mockOnClose}
      />
    );

    expect(screen.getByText("Équipement")).toBeInTheDocument();
  });

  it("should render without elementLength", () => {
    const equipmentWithoutLength: BackendEquipment = {
      id: 1,
      typeId: 10,
      pointId: 5,
      elements: 15,
    };

    render(
      <EquipmentDeleteModal
        equipment={equipmentWithoutLength}
        equipmentType={mockEquipmentType}
        poiName="Test POI"
        onClose={mockOnClose}
      />
    );

    expect(screen.queryByText(/Longueur\/élément/)).not.toBeInTheDocument();
  });

  it("should call onClose when cancel button is clicked", () => {
    render(
      <EquipmentDeleteModal
        equipment={mockEquipment}
        equipmentType={mockEquipmentType}
        poiName="Test POI"
        onClose={mockOnClose}
      />
    );

    const cancelButton = screen.getByText("Annuler");
    fireEvent.click(cancelButton);

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("should show submitting state when delete button is clicked", () => {
    render(
      <EquipmentDeleteModal
        equipment={mockEquipment}
        equipmentType={mockEquipmentType}
        poiName="Test POI"
        onClose={mockOnClose}
      />
    );

    const deleteButton = screen.getByText("Supprimer");
    fireEvent.click(deleteButton);

    expect(screen.getByText("Suppression...")).toBeInTheDocument();
  });

  it("should disable buttons when deleting", () => {
    render(
      <EquipmentDeleteModal
        equipment={mockEquipment}
        equipmentType={mockEquipmentType}
        poiName="Test POI"
        onClose={mockOnClose}
      />
    );

    const deleteButton = screen.getByText("Supprimer");
    fireEvent.click(deleteButton);

    const cancelButton = screen.getByText("Annuler");
    expect(cancelButton).toBeDisabled();
    expect(screen.getByText("Suppression...")).toBeDisabled();
  });

  it("should render form with correct hidden inputs", () => {
    const { container } = render(
      <EquipmentDeleteModal
        equipment={mockEquipment}
        equipmentType={mockEquipmentType}
        poiName="Test POI"
        onClose={mockOnClose}
      />
    );

    const intentInput = container.querySelector('input[name="intent"]');
    const equipmentIdInput = container.querySelector('input[name="equipmentId"]');

    expect(intentInput).toHaveAttribute("value", "delete-equipment");
    expect(equipmentIdInput).toHaveAttribute("value", "1");
  });

  it("should have correct form action", () => {
    const { container } = render(
      <EquipmentDeleteModal
        equipment={mockEquipment}
        equipmentType={mockEquipmentType}
        poiName="Test POI"
        onClose={mockOnClose}
      />
    );

    const form = container.querySelector("form");
    expect(form).toHaveAttribute("action", "/map");
  });

  it("should display DraggableModal with correct props", () => {
    render(
      <EquipmentDeleteModal
        equipment={mockEquipment}
        equipmentType={mockEquipmentType}
        poiName="Test POI"
        onClose={mockOnClose}
      />
    );

    const modal = screen.getByTestId("draggable-modal");
    expect(modal).toHaveAttribute("data-open", "true");
    expect(screen.getByTestId("modal-title")).toHaveTextContent("Supprimer l'équipement");
  });

  it("should call onClose when modal close button is clicked", () => {
    render(
      <EquipmentDeleteModal
        equipment={mockEquipment}
        equipmentType={mockEquipmentType}
        poiName="Test POI"
        onClose={mockOnClose}
      />
    );

    const modalCloseButton = screen.getByTestId("modal-close");
    fireEvent.click(modalCloseButton);

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });
});
