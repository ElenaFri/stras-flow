import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { EventFormStep2 } from "~/components/events/EventFormStep2";
import { mockToast } from "../../testHelpers/toastHelpers";

// Mock Form component
vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    Form: ({ children, onSubmit, method, ...props }: any) => (
      <form onSubmit={onSubmit} method={method} {...props}>
        {children}
      </form>
    ),
  };
});

const renderWithRouter = (component: React.ReactElement) => {
  return render(<MemoryRouter>{component}</MemoryRouter>);
};

describe("EventFormStep2", () => {
  const defaultProps = {
    startDate: "",
    endDate: "",
    searchParams: new URLSearchParams(),
    onNext: vi.fn(),
    onBack: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Rendu des champs", () => {
    it("affiche le label Date de début", () => {
      renderWithRouter(<EventFormStep2 {...defaultProps} />);
      expect(screen.getByText(/Date de début/)).toBeInTheDocument();
    });

    it("affiche le label Date de fin", () => {
      renderWithRouter(<EventFormStep2 {...defaultProps} />);
      expect(screen.getByText(/Date de fin/)).toBeInTheDocument();
    });

    it("affiche deux champs date", () => {
      renderWithRouter(<EventFormStep2 {...defaultProps} />);
      const dateInputs = screen.getAllByDisplayValue("");
      const typeDate = dateInputs.filter(
        (input) => input.getAttribute("type") === "date"
      );
      expect(typeDate.length).toBeGreaterThanOrEqual(2);
    });

    it("les champs sont marqués comme requis", () => {
      const { container } = renderWithRouter(<EventFormStep2 {...defaultProps} />);
      const inputs = container.querySelectorAll('input[type="date"]');
      inputs.forEach((input) => {
        expect(input).toHaveAttribute("required");
      });
    });

    it("affiche les boutons Retour et Suivant", () => {
      renderWithRouter(<EventFormStep2 {...defaultProps} />);
      expect(screen.getByText("Retour")).toBeInTheDocument();
      expect(screen.getByText("Suivant")).toBeInTheDocument();
    });
  });

  describe("Valeurs par défaut", () => {
    it("affiche des champs vides si aucune date fournie", () => {
      const { container } = renderWithRouter(
        <EventFormStep2 {...defaultProps} startDate="" endDate="" />
      );
      const inputs = container.querySelectorAll('input[type="date"]');
      inputs.forEach((input) => {
        expect(input).toHaveValue("");
      });
    });

    it("affiche la date de début fournie", () => {
      const { container } = renderWithRouter(
        <EventFormStep2 {...defaultProps} startDate="2025-01-15" endDate="" />
      );
      const startInput = container.querySelector('input[name="startDate"]');
      expect(startInput).toHaveValue("2025-01-15");
    });

    it("affiche la date de fin fournie", () => {
      const { container } = renderWithRouter(
        <EventFormStep2 {...defaultProps} startDate="" endDate="2025-01-20" />
      );
      const endInput = container.querySelector('input[name="endDate"]');
      expect(endInput).toHaveValue("2025-01-20");
    });

    it("affiche les deux dates fournies", () => {
      const { container } = renderWithRouter(
        <EventFormStep2
          {...defaultProps}
          startDate="2025-01-15"
          endDate="2025-01-20"
        />
      );
      const startInput = container.querySelector('input[name="startDate"]');
      const endInput = container.querySelector('input[name="endDate"]');
      expect(startInput).toHaveValue("2025-01-15");
      expect(endInput).toHaveValue("2025-01-20");
    });
  });

  describe("Validation des dates", () => {
    it("accepte des dates valides (fin >= début)", () => {
      const onNext = vi.fn();
      const { container } = renderWithRouter(
        <EventFormStep2 {...defaultProps} onNext={onNext} />
      );

      const startInput = container.querySelector('input[name="startDate"]')!;
      const endInput = container.querySelector('input[name="endDate"]')!;

      fireEvent.change(startInput, { target: { value: "2025-01-15" } });
      fireEvent.change(endInput, { target: { value: "2025-01-20" } });
      fireEvent.click(screen.getByText("Suivant"));

      expect(onNext).toHaveBeenCalledTimes(1);
    });

    it("accepte des dates identiques (même jour)", () => {
      const onNext = vi.fn();
      const { container } = renderWithRouter(
        <EventFormStep2 {...defaultProps} onNext={onNext} />
      );

      const startInput = container.querySelector('input[name="startDate"]')!;
      const endInput = container.querySelector('input[name="endDate"]')!;

      fireEvent.change(startInput, { target: { value: "2025-01-15" } });
      fireEvent.change(endInput, { target: { value: "2025-01-15" } });
      fireEvent.click(screen.getByText("Suivant"));

      expect(onNext).toHaveBeenCalled();
    });

    it("rejette si date de fin < date de début", () => {
      const { toastSpy, cleanup } = mockToast();
      const onNext = vi.fn();
      const { container } = renderWithRouter(
        <EventFormStep2 {...defaultProps} onNext={onNext} />
      );

      const startInput = container.querySelector('input[name="startDate"]')!;
      const endInput = container.querySelector('input[name="endDate"]')!;

      fireEvent.change(startInput, { target: { value: "2025-01-20" } });
      fireEvent.change(endInput, { target: { value: "2025-01-15" } });
      fireEvent.click(screen.getByText("Suivant"));

      expect(toastSpy).toHaveBeenCalledWith(
        "La date de fin doit être postérieure ou égale à la date de début.",
        "warning"
      );
      expect(onNext).not.toHaveBeenCalled();

      cleanup();
    });

    it("passe step=3 dans les paramètres", () => {
      const onNext = vi.fn();
      const { container } = renderWithRouter(
        <EventFormStep2 {...defaultProps} onNext={onNext} />
      );

      const startInput = container.querySelector('input[name="startDate"]')!;
      const endInput = container.querySelector('input[name="endDate"]')!;

      fireEvent.change(startInput, { target: { value: "2025-01-15" } });
      fireEvent.change(endInput, { target: { value: "2025-01-20" } });
      fireEvent.click(screen.getByText("Suivant"));

      const params = onNext.mock.calls[0][0] as URLSearchParams;
      expect(params.get("step")).toBe("3");
    });

    it("inclut startDate dans les paramètres", () => {
      const onNext = vi.fn();
      const { container } = renderWithRouter(
        <EventFormStep2 {...defaultProps} onNext={onNext} />
      );

      const startInput = container.querySelector('input[name="startDate"]')!;
      const endInput = container.querySelector('input[name="endDate"]')!;

      fireEvent.change(startInput, { target: { value: "2025-01-15" } });
      fireEvent.change(endInput, { target: { value: "2025-01-20" } });
      fireEvent.click(screen.getByText("Suivant"));

      const params = onNext.mock.calls[0][0] as URLSearchParams;
      expect(params.get("startDate")).toBe("2025-01-15");
    });

    it("inclut endDate dans les paramètres", () => {
      const onNext = vi.fn();
      const { container } = renderWithRouter(
        <EventFormStep2 {...defaultProps} onNext={onNext} />
      );

      const startInput = container.querySelector('input[name="startDate"]')!;
      const endInput = container.querySelector('input[name="endDate"]')!;

      fireEvent.change(startInput, { target: { value: "2025-01-15" } });
      fireEvent.change(endInput, { target: { value: "2025-01-20" } });
      fireEvent.click(screen.getByText("Suivant"));

      const params = onNext.mock.calls[0][0] as URLSearchParams;
      expect(params.get("endDate")).toBe("2025-01-20");
    });

    it("préserve les paramètres existants", () => {
      const searchParams = new URLSearchParams();
      searchParams.set("name", "Mon Événement");
      searchParams.set("step", "2");

      const onNext = vi.fn();
      const { container } = renderWithRouter(
        <EventFormStep2 {...defaultProps} searchParams={searchParams} onNext={onNext} />
      );

      const startInput = container.querySelector('input[name="startDate"]')!;
      const endInput = container.querySelector('input[name="endDate"]')!;

      fireEvent.change(startInput, { target: { value: "2025-01-15" } });
      fireEvent.change(endInput, { target: { value: "2025-01-20" } });
      fireEvent.click(screen.getByText("Suivant"));

      const params = onNext.mock.calls[0][0] as URLSearchParams;
      expect(params.get("name")).toBe("Mon Événement");
    });
  });

  describe("Bouton Retour", () => {
    it("appelle onBack quand on clique sur Retour", () => {
      const onBack = vi.fn();
      renderWithRouter(<EventFormStep2 {...defaultProps} onBack={onBack} />);

      fireEvent.click(screen.getByText("Retour"));

      expect(onBack).toHaveBeenCalledTimes(1);
    });

    it("n'appelle pas onNext quand on retourne", () => {
      const onNext = vi.fn();
      const onBack = vi.fn();
      renderWithRouter(
        <EventFormStep2 {...defaultProps} onNext={onNext} onBack={onBack} />
      );

      fireEvent.click(screen.getByText("Retour"));

      expect(onBack).toHaveBeenCalled();
      expect(onNext).not.toHaveBeenCalled();
    });
  });

  describe("Cas limites", () => {
    it("gère des dates très éloignées dans le futur", () => {
      const onNext = vi.fn();
      const { container } = renderWithRouter(
        <EventFormStep2 {...defaultProps} onNext={onNext} />
      );

      const startInput = container.querySelector('input[name="startDate"]')!;
      const endInput = container.querySelector('input[name="endDate"]')!;

      fireEvent.change(startInput, { target: { value: "2050-01-01" } });
      fireEvent.change(endInput, { target: { value: "2050-12-31" } });
      fireEvent.click(screen.getByText("Suivant"));

      expect(onNext).toHaveBeenCalled();
    });

    it("gère une période très courte (1 jour)", () => {
      const onNext = vi.fn();
      const { container } = renderWithRouter(
        <EventFormStep2 {...defaultProps} onNext={onNext} />
      );

      const startInput = container.querySelector('input[name="startDate"]')!;
      const endInput = container.querySelector('input[name="endDate"]')!;

      fireEvent.change(startInput, { target: { value: "2025-06-15" } });
      fireEvent.change(endInput, { target: { value: "2025-06-15" } });
      fireEvent.click(screen.getByText("Suivant"));

      expect(onNext).toHaveBeenCalled();
    });

    it("gère une période très longue (1 an)", () => {
      const onNext = vi.fn();
      const { container } = renderWithRouter(
        <EventFormStep2 {...defaultProps} onNext={onNext} />
      );

      const startInput = container.querySelector('input[name="startDate"]')!;
      const endInput = container.querySelector('input[name="endDate"]')!;

      fireEvent.change(startInput, { target: { value: "2025-01-01" } });
      fireEvent.change(endInput, { target: { value: "2025-12-31" } });
      fireEvent.click(screen.getByText("Suivant"));

      expect(onNext).toHaveBeenCalled();
    });
  });
});
