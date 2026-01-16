import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { AddUserModal } from "~/components/staff/AddUserModal";
import { API_BASE_URL } from "~/components/map/constants";
import { mockToast } from "../../testHelpers/toastHelpers";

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
  }) => (
    <div data-testid="draggable-modal">
      <h2>{title}</h2>
      <button onClick={onClose} data-testid="modal-close">
        Close
      </button>
      {children}
    </div>
  ),
}));

describe("AddUserModal", () => {
  const mockOnClose = vi.fn();
  const mockOnSuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("Rendering", () => {
    it("renders the modal with title", () => {
      render(<AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />);

      expect(screen.getByText("Nouvel agent")).toBeInTheDocument();
    });

    it("renders all form field labels", () => {
      render(<AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />);

      expect(screen.getByText("Prénom *")).toBeInTheDocument();
      expect(screen.getByText("Nom *")).toBeInTheDocument();
      expect(screen.getByText("Email")).toBeInTheDocument();
      expect(screen.getByText("Téléphone")).toBeInTheDocument();
      expect(screen.getByText("Adresse")).toBeInTheDocument();
    });

    it("renders cancel and submit buttons", () => {
      render(<AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />);

      expect(screen.getByText("Annuler")).toBeInTheDocument();
      expect(screen.getByText("Ajouter")).toBeInTheDocument();
    });

    it("marks required fields with asterisk", () => {
      render(<AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />);

      expect(screen.getByText("Prénom *")).toBeInTheDocument();
      expect(screen.getByText("Nom *")).toBeInTheDocument();
    });

    it("renders correct form inputs", () => {
      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      // Check for specific input types
      const textInputs = container.querySelectorAll("input[type='text']");
      const emailInputs = container.querySelectorAll("input[type='email']");
      const telInputs = container.querySelectorAll("input[type='tel']");
      
      expect(textInputs).toHaveLength(3); // firstName, lastName, address
      expect(emailInputs).toHaveLength(1); // email
      expect(telInputs).toHaveLength(1); // phone
    });
  });

  describe("Form Input Handling", () => {
    it("updates firstName when typing", () => {
      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const inputs = container.querySelectorAll("input[type='text']");
      const firstNameInput = inputs[0] as HTMLInputElement;
      fireEvent.change(firstNameInput, { target: { value: "Alice" } });

      expect(firstNameInput).toHaveValue("Alice");
    });

    it("updates lastName when typing", () => {
      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const inputs = container.querySelectorAll("input[type='text']");
      const lastNameInput = inputs[1] as HTMLInputElement;
      fireEvent.change(lastNameInput, { target: { value: "Dupont" } });

      expect(lastNameInput).toHaveValue("Dupont");
    });

    it("updates email when typing", () => {
      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const emailInput = container.querySelector(
        "input[type='email']"
      ) as HTMLInputElement;
      fireEvent.change(emailInput, { target: { value: "alice@test.com" } });

      expect(emailInput).toHaveValue("alice@test.com");
    });

    it("updates phone when typing", () => {
      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const phoneInput = container.querySelector(
        "input[type='tel']"
      ) as HTMLInputElement;
      fireEvent.change(phoneInput, { target: { value: "0123456789" } });

      expect(phoneInput).toHaveValue("0123456789");
    });

    it("updates address when typing", () => {
      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const inputs = container.querySelectorAll("input[type='text']");
      const addressInput = inputs[2] as HTMLInputElement; // third text input
      fireEvent.change(addressInput, {
        target: { value: "123 Main Street" },
      });

      expect(addressInput).toHaveValue("123 Main Street");
    });
  });

  describe("Form Validation", () => {
    it("shows alert when firstName is only whitespace", async () => {
      const { toastSpy, cleanup } = mockToast();
      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const inputs = container.querySelectorAll("input[type='text']");
      fireEvent.change(inputs[0], { target: { value: "   " } });
      fireEvent.change(inputs[1], { target: { value: "Dupont" } });

      const form = container.querySelector("form")!;
      fireEvent.submit(form);

      await waitFor(() => {
        expect(toastSpy).toHaveBeenCalledWith(
          "Le prénom et le nom sont obligatoires",
          "warning"
        );
      });
      
      cleanup();
    });

    it("shows alert when lastName is only whitespace", async () => {
      const { toastSpy, cleanup } = mockToast();
      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const inputs = container.querySelectorAll("input[type='text']");
      fireEvent.change(inputs[0], { target: { value: "Alice" } });
      fireEvent.change(inputs[1], { target: { value: "   " } });

      const form = container.querySelector("form")!;
      fireEvent.submit(form);

      await waitFor(() => {
        expect(toastSpy).toHaveBeenCalledWith(
          "Le prénom et le nom sont obligatoires",
          "warning"
        );
      });
      
      cleanup();
    });
  });

  describe("Form Submission - Success", () => {
    it("calls API with required fields only", async () => {
      (global.fetch as any).mockResolvedValueOnce({ ok: true });

      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const inputs = container.querySelectorAll("input[type='text']");
      fireEvent.change(inputs[0], { target: { value: "Alice" } });
      fireEvent.change(inputs[1], { target: { value: "Dupont" } });

      const submitButton = screen.getByText("Ajouter");
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(`${API_BASE_URL}/users`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            firstName: "Alice",
            lastName: "Dupont",
            email: undefined,
            phone: undefined,
            address: undefined,
          }),
        });
      });
    });

    it("calls API with all fields filled", async () => {
      (global.fetch as any).mockResolvedValueOnce({ ok: true });

      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const textInputs = container.querySelectorAll("input[type='text']");
      const emailInput = container.querySelector("input[type='email']");
      const phoneInput = container.querySelector("input[type='tel']");

      fireEvent.change(textInputs[0], { target: { value: "Alice" } });
      fireEvent.change(textInputs[1], { target: { value: "Dupont" } });
      fireEvent.change(emailInput!, { target: { value: "alice@test.com" } });
      fireEvent.change(phoneInput!, { target: { value: "0123456789" } });
      fireEvent.change(textInputs[2], { target: { value: "123 Main St" } });

      const submitButton = screen.getByText("Ajouter");
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(`${API_BASE_URL}/users`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            firstName: "Alice",
            lastName: "Dupont",
            email: "alice@test.com",
            phone: "0123456789",
            address: "123 Main St",
          }),
        });
      });
    });

    it("trims whitespace from all fields", async () => {
      (global.fetch as any).mockResolvedValueOnce({ ok: true });

      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const textInputs = container.querySelectorAll("input[type='text']");
      const emailInput = container.querySelector("input[type='email']");
      const phoneInput = container.querySelector("input[type='tel']");

      fireEvent.change(textInputs[0], { target: { value: "  Alice  " } });
      fireEvent.change(textInputs[1], { target: { value: "  Dupont  " } });
      fireEvent.change(emailInput!, {
        target: { value: "  alice@test.com  " },
      });
      fireEvent.change(phoneInput!, { target: { value: "  0123456789  " } });
      fireEvent.change(textInputs[2], {
        target: { value: "  123 Main St  " },
      });

      const submitButton = screen.getByText("Ajouter");
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(`${API_BASE_URL}/users`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            firstName: "Alice",
            lastName: "Dupont",
            email: "alice@test.com",
            phone: "0123456789",
            address: "123 Main St",
          }),
        });
      });
    });

    it("calls onSuccess when API responds successfully", async () => {
      (global.fetch as any).mockResolvedValueOnce({ ok: true });

      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const inputs = container.querySelectorAll("input[type='text']");
      fireEvent.change(inputs[0], { target: { value: "Alice" } });
      fireEvent.change(inputs[1], { target: { value: "Dupont" } });

      const submitButton = screen.getByText("Ajouter");
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(mockOnSuccess).toHaveBeenCalledTimes(1);
      });
    });

    it("does not call onClose after successful submission", async () => {
      (global.fetch as any).mockResolvedValueOnce({ ok: true });

      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const inputs = container.querySelectorAll("input[type='text']");
      fireEvent.change(inputs[0], { target: { value: "Alice" } });
      fireEvent.change(inputs[1], { target: { value: "Dupont" } });

      const submitButton = screen.getByText("Ajouter");
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(mockOnSuccess).toHaveBeenCalled();
      });

      // onClose is called by parent after onSuccess, not by modal itself
      expect(mockOnClose).not.toHaveBeenCalled();
    });
  });

  describe("Form Submission - Error Handling", () => {
    it("shows alert when API returns error", async () => {
      const { toastSpy, cleanup } = mockToast();
      (global.fetch as any).mockResolvedValueOnce({ ok: false });

      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const inputs = container.querySelectorAll("input[type='text']");
      fireEvent.change(inputs[0], { target: { value: "Alice" } });
      fireEvent.change(inputs[1], { target: { value: "Dupont" } });

      const submitButton = screen.getByText("Ajouter");
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(toastSpy).toHaveBeenCalledWith(
          "Erreur lors de la création de l'utilisateur",
          "error"
        );
      });
      expect(mockOnSuccess).not.toHaveBeenCalled();
      
      cleanup();
    });

    it("shows alert when fetch throws exception", async () => {
      const { toastSpy, cleanup } = mockToast();
      (global.fetch as any).mockRejectedValueOnce(new Error("Network error"));

      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const inputs = container.querySelectorAll("input[type='text']");
      fireEvent.change(inputs[0], { target: { value: "Alice" } });
      fireEvent.change(inputs[1], { target: { value: "Dupont" } });

      const submitButton = screen.getByText("Ajouter");
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(toastSpy).toHaveBeenCalledWith(
          "Erreur lors de la création de l'utilisateur",
          "error"
        );
      });
      expect(mockOnSuccess).not.toHaveBeenCalled();
      
      cleanup();
    });
  });

  describe("Loading State", () => {
    it("shows 'Création...' text while submitting", async () => {
      let resolvePromise: (value: any) => void;
      const fetchPromise = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      (global.fetch as any).mockReturnValueOnce(fetchPromise);

      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const inputs = container.querySelectorAll("input[type='text']");
      fireEvent.change(inputs[0], { target: { value: "Alice" } });
      fireEvent.change(inputs[1], { target: { value: "Dupont" } });

      const submitButton = screen.getByText("Ajouter");
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText("Création...")).toBeInTheDocument();
      });

      resolvePromise!({ ok: true });
    });

    it("disables submit button while submitting", async () => {
      let resolvePromise: (value: any) => void;
      const fetchPromise = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      (global.fetch as any).mockReturnValueOnce(fetchPromise);

      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const inputs = container.querySelectorAll("input[type='text']");
      fireEvent.change(inputs[0], { target: { value: "Alice" } });
      fireEvent.change(inputs[1], { target: { value: "Dupont" } });

      const submitButton = screen.getByText("Ajouter");
      fireEvent.click(submitButton);

      await waitFor(() => {
        const loadingButton = screen.getByText("Création...");
        expect(loadingButton).toBeDisabled();
      });

      resolvePromise!({ ok: true });
    });

    it("disables cancel button while submitting", async () => {
      let resolvePromise: (value: any) => void;
      const fetchPromise = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      (global.fetch as any).mockReturnValueOnce(fetchPromise);

      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const inputs = container.querySelectorAll("input[type='text']");
      fireEvent.change(inputs[0], { target: { value: "Alice" } });
      fireEvent.change(inputs[1], { target: { value: "Dupont" } });

      fireEvent.click(screen.getByText("Ajouter"));

      await waitFor(() => {
        expect(screen.getByText("Annuler")).toBeDisabled();
      });

      resolvePromise!({ ok: true });
    });

    it("re-enables buttons after submission fails", async () => {
      const { toastSpy, cleanup } = mockToast();
      (global.fetch as any).mockResolvedValueOnce({ ok: false });

      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const inputs = container.querySelectorAll("input[type='text']");
      fireEvent.change(inputs[0], { target: { value: "Alice" } });
      fireEvent.change(inputs[1], { target: { value: "Dupont" } });

      fireEvent.click(screen.getByText("Ajouter"));

      await waitFor(() => {
        expect(toastSpy).toHaveBeenCalled();
      });

      // After error, buttons should be re-enabled
      expect(screen.getByText("Ajouter")).not.toBeDisabled();
      expect(screen.getByText("Annuler")).not.toBeDisabled();
      
      cleanup();
    });
  });

  describe("Cancel Functionality", () => {
    it("calls onClose when cancel button is clicked", () => {
      render(<AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />);

      const cancelButton = screen.getByText("Annuler");
      fireEvent.click(cancelButton);

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it("does not submit form when cancel is clicked", () => {
      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const inputs = container.querySelectorAll("input[type='text']");
      fireEvent.change(inputs[0], { target: { value: "Alice" } });
      fireEvent.change(inputs[1], { target: { value: "Dupont" } });

      const cancelButton = screen.getByText("Annuler");
      fireEvent.click(cancelButton);

      expect(global.fetch).not.toHaveBeenCalled();
      expect(mockOnSuccess).not.toHaveBeenCalled();
    });
  });

  describe("Form Structure", () => {
    it("renders correct number of text inputs", () => {
      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const textInputs = container.querySelectorAll("input[type='text']");
      expect(textInputs).toHaveLength(3); // firstName, lastName, address
    });

    it("renders email input field", () => {
      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const emailInput = container.querySelector("input[type='email']");
      expect(emailInput).toBeInTheDocument();
    });

    it("renders phone input field", () => {
      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const phoneInput = container.querySelector("input[type='tel']");
      expect(phoneInput).toBeInTheDocument();
    });

    it("renders required fields with required attribute", () => {
      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const textInputs = container.querySelectorAll("input[type='text']");
      const firstNameInput = textInputs[0] as HTMLInputElement;
      const lastNameInput = textInputs[1] as HTMLInputElement;

      expect(firstNameInput.required).toBe(true);
      expect(lastNameInput.required).toBe(true);
    });

    it("renders optional fields without required attribute", () => {
      const { container } = render(
        <AddUserModal onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const emailInput = container.querySelector(
        "input[type='email']"
      ) as HTMLInputElement;
      const phoneInput = container.querySelector(
        "input[type='tel']"
      ) as HTMLInputElement;
      const textInputs = container.querySelectorAll("input[type='text']");
      const addressInput = textInputs[2] as HTMLInputElement;

      expect(emailInput.required).toBe(false);
      expect(phoneInput.required).toBe(false);
      expect(addressInput.required).toBe(false);
    });
  });
});
