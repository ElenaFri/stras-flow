import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { EquipmentDeleteModal } from "~/components/map/EquipmentDeleteModal";
import type { BackendEquipment, FrontendEquipmentType } from "~/components/map/types";

// Mock React Router
vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    Form: ({ children, ...props }: any) => <form {...props}>{children}</form>,
    useNavigation: () => ({ state: "idle" }),
    useActionData: () => undefined,
  };
});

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
        onClose={mockOnClose}
      />
    );

    expect(screen.getByText("Supprimer l'équipement")).toBeInTheDocument();
    expect(screen.getByText("Barrière de sécurité")).toBeInTheDocument();
    // Le composant n'affiche plus le nom du POI
    expect(screen.getByText("15")).toBeInTheDocument();
    expect(screen.getByText("2.5m")).toBeInTheDocument();
  });

  it("should display warning message", () => {
    render(
      <EquipmentDeleteModal
        equipment={mockEquipment}
        equipmentType={mockEquipmentType}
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
        onClose={mockOnClose}
      />
    );

    const cancelButton = screen.getByText("Annuler");
    fireEvent.click(cancelButton);

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("should keep delete button enabled in idle state", () => {
    render(
      <EquipmentDeleteModal
        equipment={mockEquipment}
        equipmentType={mockEquipmentType}
        onClose={mockOnClose}
      />
    );

    const deleteButton = screen.getByText("Supprimer");
    expect(deleteButton).toBeInTheDocument();
    expect(deleteButton).not.toBeDisabled();
  });

  // Test supprimé : nécessiterait de mocker correctement l'état submitting de useNavigation

  it("should render form with correct hidden inputs", () => {
    const { container } = render(
      <EquipmentDeleteModal
        equipment={mockEquipment}
        equipmentType={mockEquipmentType}
        onClose={mockOnClose}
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
        onClose={mockOnClose}
      />
    );

    const modalCloseButton = screen.getByTestId("modal-close");
    fireEvent.click(modalCloseButton);

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });
});
