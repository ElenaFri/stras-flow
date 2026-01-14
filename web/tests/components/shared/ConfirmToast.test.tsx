import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ConfirmToast } from "~/components/shared/ConfirmToast";

describe("ConfirmToast", () => {
  const mockOnConfirm = vi.fn();
  const mockOnCancel = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Rendu", () => {
    it("affiche le message de confirmation", () => {
      render(
        <ConfirmToast
          message="Êtes-vous sûr ?"
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );
      expect(screen.getByText("Êtes-vous sûr ?")).toBeInTheDocument();
    });

    it("affiche le bouton Confirmer", () => {
      render(
        <ConfirmToast
          message="Test"
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );
      expect(screen.getByText("Confirmer")).toBeInTheDocument();
    });

    it("affiche le bouton Annuler", () => {
      render(
        <ConfirmToast
          message="Test"
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );
      expect(screen.getByText("Annuler")).toBeInTheDocument();
    });
  });

  describe("Interaction", () => {
    it("appelle onConfirm après un délai lors du clic sur Confirmer", async () => {
      vi.useFakeTimers();
      render(
        <ConfirmToast
          message="Test"
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );
      fireEvent.click(screen.getByText("Confirmer"));
      
      vi.advanceTimersByTime(200);
      expect(mockOnConfirm).toHaveBeenCalledTimes(1);
      vi.useRealTimers();
    });

    it("appelle onCancel après un délai lors du clic sur Annuler", async () => {
      vi.useFakeTimers();
      render(
        <ConfirmToast
          message="Test"
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );
      fireEvent.click(screen.getByText("Annuler"));
      
      vi.advanceTimersByTime(200);
      expect(mockOnCancel).toHaveBeenCalledTimes(1);
      vi.useRealTimers();
    });

    it("n'appelle pas onCancel lors du clic sur Confirmer", () => {
      render(
        <ConfirmToast
          message="Test"
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );
      fireEvent.click(screen.getByText("Confirmer"));
      expect(mockOnCancel).not.toHaveBeenCalled();
    });

    it("n'appelle pas onConfirm lors du clic sur Annuler", () => {
      render(
        <ConfirmToast
          message="Test"
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );
      fireEvent.click(screen.getByText("Annuler"));
      expect(mockOnConfirm).not.toHaveBeenCalled();
    });
  });

  describe("Style", () => {
    it("rend le toast de confirmation", () => {
      const { container } = render(
        <ConfirmToast
          message="Test"
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );
      expect(container.firstChild).toBeInTheDocument();
    });

    it("utilise le rôle alertdialog", () => {
      render(
        <ConfirmToast
          message="Test"
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );
      const dialog = screen.getByRole("alertdialog");
      expect(dialog).toBeInTheDocument();
    });
  });
});
