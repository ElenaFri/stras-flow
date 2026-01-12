import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { InterventionModal } from "~/components/intervention/InterventionModal";

// Mock DraggableModal
vi.mock("~/components/common/DraggableModal", () => ({
  DraggableModal: ({
    isOpen,
    onClose,
    title,
    children,
  }: {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
  }) =>
    isOpen ? (
      <div data-testid="draggable-modal">
        <h2>{title}</h2>
        <button onClick={onClose} data-testid="modal-close">
          Close
        </button>
        {children}
      </div>
    ) : null,
}));

describe("InterventionModal", () => {
  const mockPoint = {
    id: 1,
    name: "Point Test",
    address: "123 Rue de Test",
    lat: 48.5,
    lon: 7.5,
    comment: "Commentaire de test",
    expectedInstall: "2024-03-15T10:00:00Z",
    expectedRemove: "2024-03-20T15:00:00Z",
  };

  const mockOnClose = vi.fn();
  const mockOnSave = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockOnSave.mockResolvedValue(undefined);
    global.console.error = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("Rendering", () => {
    it("renders modal with title", () => {
      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      expect(
        screen.getByText("Planifier les interventions")
      ).toBeInTheDocument();
    });

    it("displays point name", () => {
      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      expect(screen.getByText("Point Test")).toBeInTheDocument();
    });

    it("displays point address", () => {
      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const addressInput = screen.getByPlaceholderText("Saisir l'adresse du point");
      expect(addressInput).toHaveValue("123 Rue de Test");
    });

    it("displays point comment when provided", () => {
      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      expect(screen.getByText("Commentaire de test")).toBeInTheDocument();
    });

    it("shows empty address input when address is missing", () => {
      const pointWithoutAddress = { ...mockPoint, address: undefined };

      render(
        <InterventionModal
          point={pointWithoutAddress}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const addressInput = screen.getByPlaceholderText("Saisir l'adresse du point");
      expect(addressInput).toHaveValue("");
    });

    it("does not display comment section when comment is missing", () => {
      const pointWithoutComment = { ...mockPoint, comment: undefined };

      render(
        <InterventionModal
          point={pointWithoutComment}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      expect(screen.queryByText("Commentaire de test")).not.toBeInTheDocument();
    });

    it("renders install date label", () => {
      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      expect(
        screen.getByText("Date et heure de pose prévue")
      ).toBeInTheDocument();
    });

    it("renders remove date label", () => {
      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      expect(
        screen.getByText("Date et heure de dépose prévue")
      ).toBeInTheDocument();
    });

    it("renders cancel button", () => {
      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      expect(screen.getByText("Annuler")).toBeInTheDocument();
    });

    it("renders save button with default text", () => {
      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      expect(screen.getByText("Enregistrer")).toBeInTheDocument();
    });
  });

  describe("Date Inputs - Initial Values", () => {
    it("pre-fills install date when provided", () => {
      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const inputs = screen.getAllByDisplayValue(/2024-03-15/);
      expect(inputs.length).toBeGreaterThan(0);
    });

    it("pre-fills remove date when provided", () => {
      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const inputs = screen.getAllByDisplayValue(/2024-03-20/);
      expect(inputs.length).toBeGreaterThan(0);
    });

    it("shows empty install date when not provided", () => {
      const pointWithoutDates = {
        ...mockPoint,
        expectedInstall: undefined,
        expectedRemove: undefined,
      };

      render(
        <InterventionModal
          point={pointWithoutDates}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const dateInputs = document.querySelectorAll('input[type="datetime-local"]');
      expect(dateInputs[0]).toHaveValue("");
    });

    it("shows empty remove date when not provided", () => {
      const pointWithoutDates = {
        ...mockPoint,
        expectedInstall: undefined,
        expectedRemove: undefined,
      };

      render(
        <InterventionModal
          point={pointWithoutDates}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const dateInputs = document.querySelectorAll('input[type="datetime-local"]');
      expect(dateInputs[1]).toHaveValue("");
    });
  });

  describe("Date Input Handling", () => {
    it("updates install date when changed", () => {
      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const dateInputs = document.querySelectorAll('input[type="datetime-local"]');
      const installInput = dateInputs[0] as HTMLInputElement;

      fireEvent.change(installInput, {
        target: { value: "2024-04-01T12:00" },
      });

      expect(installInput.value).toBe("2024-04-01T12:00");
    });

    it("updates remove date when changed", () => {
      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const dateInputs = document.querySelectorAll('input[type="datetime-local"]');
      const removeInput = dateInputs[1] as HTMLInputElement;

      fireEvent.change(removeInput, {
        target: { value: "2024-04-10T16:00" },
      });

      expect(removeInput.value).toBe("2024-04-10T16:00");
    });
  });

  describe("Form Submission - Success", () => {
    it("calls onSave with correct parameters when dates are provided", async () => {
      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const dateInputs = document.querySelectorAll('input[type="datetime-local"]');
      const installInput = dateInputs[0] as HTMLInputElement;
      const removeInput = dateInputs[1] as HTMLInputElement;

      fireEvent.change(installInput, {
        target: { value: "2024-05-01T10:00" },
      });
      fireEvent.change(removeInput, {
        target: { value: "2024-05-05T15:00" },
      });

      const form = screen.getByText("Enregistrer").closest("form")!;
      fireEvent.submit(form);

      await waitFor(() => {
        expect(mockOnSave).toHaveBeenCalledWith(
          1,
          new Date("2024-05-01T10:00").toISOString(),
          new Date("2024-05-05T15:00").toISOString(),
          "123 Rue de Test"
        );
      });
    });

    it("calls onSave with undefined for empty install date", async () => {
      const pointWithoutDates = {
        ...mockPoint,
        expectedInstall: undefined,
        expectedRemove: undefined,
      };

      render(
        <InterventionModal
          point={pointWithoutDates}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const form = screen.getByText("Enregistrer").closest("form")!;
      fireEvent.submit(form);

      await waitFor(() => {
        expect(mockOnSave).toHaveBeenCalledWith(1, undefined, undefined, "123 Rue de Test");
      });
    });

    it("closes modal after successful save", async () => {
      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const form = screen.getByText("Enregistrer").closest("form")!;
      fireEvent.submit(form);

      await waitFor(() => {
        expect(mockOnClose).toHaveBeenCalled();
      });
    });

    it("shows submitting text while saving", async () => {
      mockOnSave.mockImplementation(
        () => new Promise((resolve) => setTimeout(resolve, 100))
      );

      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const form = screen.getByText("Enregistrer").closest("form")!;
      fireEvent.submit(form);

      await waitFor(() => {
        expect(screen.getByText("Enregistrement...")).toBeInTheDocument();
      });
    });

    it("disables buttons while submitting", async () => {
      mockOnSave.mockImplementation(
        () => new Promise((resolve) => setTimeout(resolve, 100))
      );

      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const form = screen.getByText("Enregistrer").closest("form")!;
      fireEvent.submit(form);

      await waitFor(() => {
        const submitButton = screen.getByText("Enregistrement...");
        const cancelButton = screen.getByText("Annuler");
        expect(submitButton).toBeDisabled();
        expect(cancelButton).toBeDisabled();
      });
    });
  });

  describe("Form Submission - Error Handling", () => {
    it("logs error when save fails", async () => {
      const error = new Error("Save failed");
      mockOnSave.mockRejectedValueOnce(error);

      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const form = screen.getByText("Enregistrer").closest("form")!;
      fireEvent.submit(form);

      await waitFor(() => {
        expect(console.error).toHaveBeenCalledWith("Erreur:", error);
      });
    });

    it("keeps modal state after save error", async () => {
      mockOnSave.mockRejectedValueOnce(new Error("Save failed"));

      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const form = screen.getByText("Enregistrer").closest("form")!;
      fireEvent.submit(form);

      await waitFor(() => {
        expect(console.error).toHaveBeenCalled();
      });

      // Modal should still be visible (not closed by the submit handler)
      expect(screen.getByText("Planifier les interventions")).toBeInTheDocument();
    });

    it("re-enables buttons after error", async () => {
      mockOnSave.mockRejectedValueOnce(new Error("Save failed"));

      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const form = screen.getByText("Enregistrer").closest("form")!;
      fireEvent.submit(form);

      await waitFor(() => {
        expect(console.error).toHaveBeenCalled();
      });

      await waitFor(() => {
        const submitButton = screen.getByText("Enregistrer");
        const cancelButton = screen.getByText("Annuler");
        expect(submitButton).not.toBeDisabled();
        expect(cancelButton).not.toBeDisabled();
      });
    });
  });

  describe("Cancel Functionality", () => {
    it("calls onClose when cancel button is clicked", () => {
      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const cancelButton = screen.getByText("Annuler");
      fireEvent.click(cancelButton);

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it("does not call onSave when cancel is clicked", () => {
      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const cancelButton = screen.getByText("Annuler");
      fireEvent.click(cancelButton);

      expect(mockOnSave).not.toHaveBeenCalled();
    });
  });

  describe("Form Structure", () => {
    it("has correct number of datetime inputs", () => {
      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const dateInputs = document.querySelectorAll('input[type="datetime-local"]');
      expect(dateInputs.length).toBe(2);
    });

    it("has correct number of buttons", () => {
      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const buttons = screen.getAllByRole("button");
      // 3 buttons: modal close, Annuler, Enregistrer
      expect(buttons.length).toBe(3);
    });
  });

  describe("Date Conversion", () => {
    it("converts install date to ISO string for API", async () => {
      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const dateInputs = document.querySelectorAll('input[type="datetime-local"]');
      const installInput = dateInputs[0] as HTMLInputElement;

      fireEvent.change(installInput, {
        target: { value: "2024-06-15T14:30" },
      });

      const form = screen.getByText("Enregistrer").closest("form")!;
      fireEvent.submit(form);

      await waitFor(() => {
        expect(mockOnSave).toHaveBeenCalled();
        const installArg = mockOnSave.mock.calls[0][1];
        expect(installArg).toMatch(/2024-06-15T.*Z$/);
      });
    });

    it("converts remove date to ISO string for API", async () => {
      render(
        <InterventionModal
          point={mockPoint}
          onClose={mockOnClose}
          onSave={mockOnSave}
        />
      );

      const dateInputs = document.querySelectorAll('input[type="datetime-local"]');
      const removeInput = dateInputs[1] as HTMLInputElement;

      fireEvent.change(removeInput, {
        target: { value: "2024-06-20T16:45" },
      });

      const form = screen.getByText("Enregistrer").closest("form")!;
      fireEvent.submit(form);

      await waitFor(() => {
        expect(mockOnSave).toHaveBeenCalled();
        const removeArg = mockOnSave.mock.calls[0][2];
        expect(removeArg).toMatch(/2024-06-20T.*Z$/);
      });
    });
  });
});
