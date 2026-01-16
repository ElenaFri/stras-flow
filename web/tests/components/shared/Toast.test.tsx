import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Toast } from "~/components/shared/Toast";

describe("Toast", () => {
  const mockOnClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Rendu", () => {
    it("affiche le message du toast", () => {
      render(<Toast message="Test message" onClose={mockOnClose} />);
      expect(screen.getByText("Test message")).toBeInTheDocument();
    });

    it("affiche le toast de type success", () => {
      render(<Toast message="Success!" type="success" onClose={mockOnClose} />);
      expect(screen.getByText("Success!")).toBeInTheDocument();
    });

    it("affiche le toast de type error", () => {
      render(<Toast message="Error!" type="error" onClose={mockOnClose} />);
      expect(screen.getByText("Error!")).toBeInTheDocument();
    });

    it("affiche le toast de type warning", () => {
      render(<Toast message="Warning!" type="warning" onClose={mockOnClose} />);
      expect(screen.getByText("Warning!")).toBeInTheDocument();
    });

    it("affiche le toast de type info", () => {
      render(<Toast message="Info!" type="info" onClose={mockOnClose} />);
      expect(screen.getByText("Info!")).toBeInTheDocument();
    });
  });

  describe("Interaction", () => {
    it("appelle onClose lors du clic sur le bouton fermer", () => {
      render(<Toast message="Test" onClose={mockOnClose} />);
      const closeButton = screen.getByText("×");
      fireEvent.click(closeButton);
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it("affiche le bouton de fermeture", () => {
      render(<Toast message="Test" onClose={mockOnClose} />);
      expect(screen.getByText("×")).toBeInTheDocument();
    });
  });

  describe("Style", () => {
    it("rend le toast", () => {
      const { container } = render(<Toast message="Test" onClose={mockOnClose} />);
      expect(container.firstChild).toBeInTheDocument();
    });
  });
});
