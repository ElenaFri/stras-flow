import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { EquipmentRotationControl } from "~/components/map/EquipmentRotationControl";
import type { BackendEquipment } from "~/components/map/types";

describe("EquipmentRotationControl", () => {
  const mockEquipment: BackendEquipment = {
    id: 1,
    typeId: 1,
    eventId: 1,
    poiId: 1,
    elements: 5,
    elementLength: 2.5,
    lat: 48.5734,
    lon: 7.7521,
    type: {
      id: 1,
      name: "Barrière Nadar",
      description: "Barrière de sécurité",
    },
  };

  const mockOnRotate = vi.fn();
  const mockOnSave = vi.fn();
  const mockOnCancel = vi.fn();

  it("affiche les informations de l'équipement", () => {
    render(
      <EquipmentRotationControl
        equipment={mockEquipment}
        onRotate={mockOnRotate}
        onSave={mockOnSave}
        onCancel={mockOnCancel}
      />
    );

    expect(screen.getByText(/Barrière Nadar/)).toBeInTheDocument();
    expect(screen.getByText(/5 élément\(s\)/)).toBeInTheDocument();
    expect(screen.getByText(/2\.5m/)).toBeInTheDocument();
  });

  it("affiche le slider de rotation", () => {
    render(
      <EquipmentRotationControl
        equipment={mockEquipment}
        onRotate={mockOnRotate}
        onSave={mockOnSave}
        onCancel={mockOnCancel}
      />
    );

    const slider = screen.getByRole("slider");
    expect(slider).toBeInTheDocument();
    expect(slider).toHaveAttribute("min", "-180");
    expect(slider).toHaveAttribute("max", "180");
    expect(slider).toHaveAttribute("step", "1");
  });

  it("affiche tous les boutons de rotation rapide", () => {
    render(
      <EquipmentRotationControl
        equipment={mockEquipment}
        onRotate={mockOnRotate}
        onSave={mockOnSave}
        onCancel={mockOnCancel}
      />
    );

    expect(screen.getByTitle("Pivoter de -45°")).toBeInTheDocument();
    expect(screen.getByTitle("Pivoter de -15°")).toBeInTheDocument();
    expect(screen.getByTitle("Pivoter de -5°")).toBeInTheDocument();
    expect(screen.getByTitle("Pivoter de +5°")).toBeInTheDocument();
    expect(screen.getByTitle("Pivoter de +15°")).toBeInTheDocument();
    expect(screen.getByTitle("Pivoter de +45°")).toBeInTheDocument();
  });

  it("appelle onRotate avec le bon angle lors du changement du slider", () => {
    render(
      <EquipmentRotationControl
        equipment={mockEquipment}
        onRotate={mockOnRotate}
        onSave={mockOnSave}
        onCancel={mockOnCancel}
      />
    );

    const slider = screen.getByRole("slider");
    fireEvent.change(slider, { target: { value: "45" } });

    expect(mockOnRotate).toHaveBeenCalledWith(45);
  });

  it("appelle onRotate avec l'angle cumulé lors du clic sur un bouton", () => {
    render(
      <EquipmentRotationControl
        equipment={mockEquipment}
        onRotate={mockOnRotate}
        onSave={mockOnSave}
        onCancel={mockOnCancel}
      />
    );

    const button45 = screen.getByTitle("Pivoter de +45°");
    fireEvent.click(button45);

    expect(mockOnRotate).toHaveBeenCalledWith(45);

    // Cliquer à nouveau devrait cumuler
    fireEvent.click(button45);
    expect(mockOnRotate).toHaveBeenCalledWith(90);
  });

  it("réinitialise l'angle à 0 lors du clic sur le bouton de réinitialisation", () => {
    render(
      <EquipmentRotationControl
        equipment={mockEquipment}
        onRotate={mockOnRotate}
        onSave={mockOnSave}
        onCancel={mockOnCancel}
      />
    );

    // D'abord, changer l'angle
    const slider = screen.getByRole("slider");
    fireEvent.change(slider, { target: { value: "90" } });

    // Puis réinitialiser
    const resetButton = screen.getByText(/Réinitialiser/);
    fireEvent.click(resetButton);

    expect(mockOnRotate).toHaveBeenCalledWith(0);
  });

  it("appelle onSave lors du clic sur Sauvegarder", () => {
    render(
      <EquipmentRotationControl
        equipment={mockEquipment}
        onRotate={mockOnRotate}
        onSave={mockOnSave}
        onCancel={mockOnCancel}
      />
    );

    const saveButton = screen.getByText(/Sauvegarder/);
    fireEvent.click(saveButton);

    expect(mockOnSave).toHaveBeenCalled();
  });

  it("appelle onCancel lors du clic sur Annuler", () => {
    render(
      <EquipmentRotationControl
        equipment={mockEquipment}
        onRotate={mockOnRotate}
        onSave={mockOnSave}
        onCancel={mockOnCancel}
      />
    );

    const cancelButton = screen.getByText("Annuler");
    fireEvent.click(cancelButton);

    expect(mockOnCancel).toHaveBeenCalled();
  });

  it("affiche l'angle actuel", () => {
    render(
      <EquipmentRotationControl
        equipment={mockEquipment}
        onRotate={mockOnRotate}
        onSave={mockOnSave}
        onCancel={mockOnCancel}
      />
    );

    expect(screen.getByText(/Angle : 0°/)).toBeInTheDocument();

    const slider = screen.getByRole("slider");
    fireEvent.change(slider, { target: { value: "75" } });

    expect(screen.getByText(/Angle : 75°/)).toBeInTheDocument();
  });

  it("gère les équipements sans type", () => {
    const equipmentWithoutType: BackendEquipment = {
      ...mockEquipment,
      type: undefined,
    };

    render(
      <EquipmentRotationControl
        equipment={equipmentWithoutType}
        onRotate={mockOnRotate}
        onSave={mockOnSave}
        onCancel={mockOnCancel}
      />
    );

    expect(screen.getByText(/Type 1/)).toBeInTheDocument();
  });

  it("gère les équipements sans elementLength", () => {
    const equipmentWithoutLength: BackendEquipment = {
      ...mockEquipment,
      elementLength: null,
    };

    render(
      <EquipmentRotationControl
        equipment={equipmentWithoutLength}
        onRotate={mockOnRotate}
        onSave={mockOnSave}
        onCancel={mockOnCancel}
      />
    );

    expect(screen.getByText(/5 élément\(s\)/)).toBeInTheDocument();
    expect(screen.queryByText(/m$/)).not.toBeInTheDocument();
  });

  it("les boutons négatifs décrémentent l'angle", () => {
    render(
      <EquipmentRotationControl
        equipment={mockEquipment}
        onRotate={mockOnRotate}
        onSave={mockOnSave}
        onCancel={mockOnCancel}
      />
    );

    const buttonMinus5 = screen.getByTitle("Pivoter de -5°");
    fireEvent.click(buttonMinus5);

    expect(mockOnRotate).toHaveBeenCalledWith(-5);

    fireEvent.click(buttonMinus5);
    expect(mockOnRotate).toHaveBeenCalledWith(-10);
  });

  it("combine les rotations positives et négatives", () => {
    render(
      <EquipmentRotationControl
        equipment={mockEquipment}
        onRotate={mockOnRotate}
        onSave={mockOnSave}
        onCancel={mockOnCancel}
      />
    );

    const buttonPlus45 = screen.getByTitle("Pivoter de +45°");
    const buttonMinus15 = screen.getByTitle("Pivoter de -15°");

    fireEvent.click(buttonPlus45); // +45
    expect(mockOnRotate).toHaveBeenCalledWith(45);

    fireEvent.click(buttonMinus15); // +45 - 15 = +30
    expect(mockOnRotate).toHaveBeenCalledWith(30);
  });
});
