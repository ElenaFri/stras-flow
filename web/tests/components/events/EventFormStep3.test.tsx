import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { EventFormStep3 } from "~/components/events/EventFormStep3";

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

describe("EventFormStep3", () => {
  const defaultProps = {
    description: "",
    searchParams: new URLSearchParams(),
    onNext: vi.fn(),
    onBack: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Rendu du formulaire", () => {
    it("affiche le label Description", () => {
      renderWithRouter(<EventFormStep3 {...defaultProps} />);
      expect(screen.getByText(/Description/)).toBeInTheDocument();
    });

    it("indique que la description est optionnelle", () => {
      renderWithRouter(<EventFormStep3 {...defaultProps} />);
      expect(screen.getByText(/optionnelle/)).toBeInTheDocument();
    });

    it("affiche un textarea", () => {
      renderWithRouter(<EventFormStep3 {...defaultProps} />);
      const textarea = screen.getByPlaceholderText(/Décrivez votre événement/);
      expect(textarea.tagName).toBe("TEXTAREA");
    });

    it("le textarea a 4 lignes", () => {
      renderWithRouter(<EventFormStep3 {...defaultProps} />);
      const textarea = screen.getByPlaceholderText(/Décrivez votre événement/);
      expect(textarea).toHaveAttribute("rows", "4");
    });

    it("affiche les boutons Retour et Suivant", () => {
      renderWithRouter(<EventFormStep3 {...defaultProps} />);
      expect(screen.getByText("Retour")).toBeInTheDocument();
      expect(screen.getByText("Suivant")).toBeInTheDocument();
    });
  });

  describe("Valeurs par défaut", () => {
    it("affiche un textarea vide par défaut", () => {
      renderWithRouter(<EventFormStep3 {...defaultProps} description="" />);
      const textarea = screen.getByPlaceholderText(/Décrivez votre événement/);
      expect(textarea).toHaveValue("");
    });

    it("affiche la description existante", () => {
      renderWithRouter(
        <EventFormStep3 {...defaultProps} description="Événement festif" />
      );
      const textarea = screen.getByPlaceholderText(/Décrivez votre événement/);
      expect(textarea).toHaveValue("Événement festif");
    });
  });

  describe("Saisie et validation", () => {
    it("permet de saisir une description", () => {
      renderWithRouter(<EventFormStep3 {...defaultProps} />);
      const textarea = screen.getByPlaceholderText(/Décrivez votre événement/);
      
      fireEvent.change(textarea, { target: { value: "Ma description" } });
      
      expect(textarea).toHaveValue("Ma description");
    });

    it("accepte une description vide (optionnelle)", () => {
      const onNext = vi.fn();
      renderWithRouter(<EventFormStep3 {...defaultProps} onNext={onNext} />);
      
      fireEvent.click(screen.getByText("Suivant"));
      
      expect(onNext).toHaveBeenCalled();
    });

    it("accepte une description remplie", () => {
      const onNext = vi.fn();
      renderWithRouter(<EventFormStep3 {...defaultProps} onNext={onNext} />);
      
      const textarea = screen.getByPlaceholderText(/Décrivez votre événement/);
      fireEvent.change(textarea, { target: { value: "Belle description" } });
      fireEvent.click(screen.getByText("Suivant"));
      
      expect(onNext).toHaveBeenCalled();
    });

    it("passe step=4 dans les paramètres", () => {
      const onNext = vi.fn();
      renderWithRouter(<EventFormStep3 {...defaultProps} onNext={onNext} />);
      
      fireEvent.click(screen.getByText("Suivant"));
      
      const params = onNext.mock.calls[0][0] as URLSearchParams;
      expect(params.get("step")).toBe("4");
    });

    it("inclut la description dans les paramètres", () => {
      const onNext = vi.fn();
      renderWithRouter(<EventFormStep3 {...defaultProps} onNext={onNext} />);
      
      const textarea = screen.getByPlaceholderText(/Décrivez votre événement/);
      fireEvent.change(textarea, { target: { value: "Test description" } });
      fireEvent.click(screen.getByText("Suivant"));
      
      const params = onNext.mock.calls[0][0] as URLSearchParams;
      expect(params.get("description")).toBe("Test description");
    });

    it("préserve les paramètres existants", () => {
      const searchParams = new URLSearchParams();
      searchParams.set("name", "Mon Événement");
      searchParams.set("startDate", "2025-01-15");
      
      const onNext = vi.fn();
      renderWithRouter(
        <EventFormStep3 {...defaultProps} searchParams={searchParams} onNext={onNext} />
      );
      
      fireEvent.click(screen.getByText("Suivant"));
      
      const params = onNext.mock.calls[0][0] as URLSearchParams;
      expect(params.get("name")).toBe("Mon Événement");
      expect(params.get("startDate")).toBe("2025-01-15");
    });
  });

  describe("Bouton Retour", () => {
    it("appelle onBack", () => {
      const onBack = vi.fn();
      renderWithRouter(<EventFormStep3 {...defaultProps} onBack={onBack} />);
      
      fireEvent.click(screen.getByText("Retour"));
      
      expect(onBack).toHaveBeenCalledTimes(1);
    });

    it("n'appelle pas onNext quand on retourne", () => {
      const onNext = vi.fn();
      const onBack = vi.fn();
      renderWithRouter(
        <EventFormStep3 {...defaultProps} onNext={onNext} onBack={onBack} />
      );
      
      fireEvent.click(screen.getByText("Retour"));
      
      expect(onNext).not.toHaveBeenCalled();
    });
  });

  describe("Cas limites", () => {
    it("gère une description très longue", () => {
      const onNext = vi.fn();
      const longDesc = "A".repeat(1000);
      
      renderWithRouter(<EventFormStep3 {...defaultProps} onNext={onNext} />);
      
      const textarea = screen.getByPlaceholderText(/Décrivez votre événement/);
      fireEvent.change(textarea, { target: { value: longDesc } });
      fireEvent.click(screen.getByText("Suivant"));
      
      expect(onNext).toHaveBeenCalled();
      const params = onNext.mock.calls[0][0] as URLSearchParams;
      expect(params.get("description")).toBe(longDesc);
    });

    it("gère les caractères spéciaux", () => {
      const onNext = vi.fn();
      renderWithRouter(<EventFormStep3 {...defaultProps} onNext={onNext} />);
      
      const textarea = screen.getByPlaceholderText(/Décrivez votre événement/);
      fireEvent.change(textarea, { target: { value: "Événement d'été 2025 @#$%" } });
      fireEvent.click(screen.getByText("Suivant"));
      
      expect(onNext).toHaveBeenCalled();
    });

    it("gère les sauts de ligne", () => {
      const onNext = vi.fn();
      renderWithRouter(<EventFormStep3 {...defaultProps} onNext={onNext} />);
      
      const textarea = screen.getByPlaceholderText(/Décrivez votre événement/);
      fireEvent.change(textarea, { target: { value: "Line 1\nLine 2\nLine 3" } });
      fireEvent.click(screen.getByText("Suivant"));
      
      expect(onNext).toHaveBeenCalled();
    });
  });
});
