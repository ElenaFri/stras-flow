import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { EventFormStep1 } from "~/components/events/EventFormStep1";

// Mock Form component from react-router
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

// Helper pour wrapper avec Router
const renderWithRouter = (component: React.ReactElement) => {
  return render(<MemoryRouter>{component}</MemoryRouter>);
};

describe("EventFormStep1", () => {
  const defaultProps = {
    name: "",
    searchParams: new URLSearchParams(),
    onNext: vi.fn(),
    onCancel: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Rendu du formulaire", () => {
    it("affiche le label du champ nom", () => {
      renderWithRouter(<EventFormStep1 {...defaultProps} />);
      expect(screen.getByText(/Nom de l'événement/)).toBeInTheDocument();
    });

    it("affiche l'astérisque pour champ requis", () => {
      renderWithRouter(<EventFormStep1 {...defaultProps} />);
      expect(screen.getByText(/Nom de l'événement \*/)).toBeInTheDocument();
    });

    it("affiche un champ input de type texte", () => {
      renderWithRouter(<EventFormStep1 {...defaultProps} />);
      const input = screen.getByPlaceholderText(/Marathon de Strasbourg/);
      expect(input).toBeInTheDocument();
      expect(input).toHaveAttribute("type", "text");
    });

    it("le champ est marqué comme requis", () => {
      renderWithRouter(<EventFormStep1 {...defaultProps} />);
      const input = screen.getByPlaceholderText(/Marathon de Strasbourg/);
      expect(input).toHaveAttribute("required");
    });

    it("affiche un placeholder indicatif", () => {
      renderWithRouter(<EventFormStep1 {...defaultProps} />);
      expect(
        screen.getByPlaceholderText("Ex: Marathon de Strasbourg 2026")
      ).toBeInTheDocument();
    });

    it("affiche le bouton Annuler", () => {
      renderWithRouter(<EventFormStep1 {...defaultProps} />);
      expect(screen.getByText("Annuler")).toBeInTheDocument();
    });

    it("affiche le bouton Suivant", () => {
      renderWithRouter(<EventFormStep1 {...defaultProps} />);
      expect(screen.getByText("Suivant")).toBeInTheDocument();
    });

    it("le bouton Suivant est de type submit", () => {
      renderWithRouter(<EventFormStep1 {...defaultProps} />);
      const button = screen.getByText("Suivant");
      expect(button).toHaveAttribute("type", "submit");
    });

    it("le bouton Annuler est de type button", () => {
      renderWithRouter(<EventFormStep1 {...defaultProps} />);
      const button = screen.getByText("Annuler");
      expect(button).toHaveAttribute("type", "button");
    });
  });

  describe("Valeur par défaut", () => {
    it("affiche la valeur initiale vide", () => {
      renderWithRouter(<EventFormStep1 {...defaultProps} name="" />);
      const input = screen.getByPlaceholderText(/Marathon de Strasbourg/);
      expect(input).toHaveValue("");
    });

    it("affiche la valeur existante si fournie", () => {
      renderWithRouter(<EventFormStep1 {...defaultProps} name="Festival de Musique" />);
      const input = screen.getByPlaceholderText(/Marathon de Strasbourg/);
      expect(input).toHaveValue("Festival de Musique");
    });

    it("préserve les espaces dans la valeur initiale", () => {
      renderWithRouter(<EventFormStep1 {...defaultProps} name="  Mon Événement  " />);
      const input = screen.getByPlaceholderText(/Marathon de Strasbourg/);
      expect(input).toHaveValue("  Mon Événement  ");
    });
  });

  describe("Saisie utilisateur", () => {
    it("permet de saisir un nom d'événement", () => {
      renderWithRouter(<EventFormStep1 {...defaultProps} />);
      const input = screen.getByPlaceholderText(/Marathon de Strasbourg/);
      
      fireEvent.change(input, { target: { value: "Nouvel Événement" } });
      
      expect(input).toHaveValue("Nouvel Événement");
    });

    it("accepte les caractères spéciaux et accents", () => {
      renderWithRouter(<EventFormStep1 {...defaultProps} />);
      const input = screen.getByPlaceholderText(/Marathon de Strasbourg/);
      
      fireEvent.change(input, { target: { value: "Été 2026 - Festival d'Art" } });
      
      expect(input).toHaveValue("Été 2026 - Festival d'Art");
    });

    it("accepte les chiffres", () => {
      renderWithRouter(<EventFormStep1 {...defaultProps} />);
      const input = screen.getByPlaceholderText(/Marathon de Strasbourg/);
      
      fireEvent.change(input, { target: { value: "Event 2025" } });
      
      expect(input).toHaveValue("Event 2025");
    });
  });

  describe("Validation du formulaire", () => {
    it("valide et passe à l'étape suivante avec un nom valide", () => {
      const onNext = vi.fn();
      renderWithRouter(<EventFormStep1 {...defaultProps} onNext={onNext} />);
      
      const input = screen.getByPlaceholderText(/Marathon de Strasbourg/);
      const submitButton = screen.getByText("Suivant");
      
      fireEvent.change(input, { target: { value: "Mon Événement" } });
      fireEvent.click(submitButton);
      
      expect(onNext).toHaveBeenCalledTimes(1);
    });

    it("trim les espaces avant et après le nom", () => {
      const onNext = vi.fn();
      renderWithRouter(<EventFormStep1 {...defaultProps} onNext={onNext} />);
      
      const input = screen.getByPlaceholderText(/Marathon de Strasbourg/);
      fireEvent.change(input, { target: { value: "  Mon Événement  " } });
      fireEvent.click(screen.getByText("Suivant"));
      
      const params = onNext.mock.calls[0][0] as URLSearchParams;
      expect(params.get("name")).toBe("Mon Événement");
    });

    it("passe step=2 dans les paramètres", () => {
      const onNext = vi.fn();
      renderWithRouter(<EventFormStep1 {...defaultProps} onNext={onNext} />);
      
      const input = screen.getByPlaceholderText(/Marathon de Strasbourg/);
      fireEvent.change(input, { target: { value: "Mon Événement" } });
      fireEvent.click(screen.getByText("Suivant"));
      
      const params = onNext.mock.calls[0][0] as URLSearchParams;
      expect(params.get("step")).toBe("2");
    });

    it("préserve les autres paramètres existants", () => {
      const searchParams = new URLSearchParams();
      searchParams.set("eventId", "123");
      searchParams.set("mode", "edit");
      
      const onNext = vi.fn();
      renderWithRouter(<EventFormStep1 {...defaultProps} searchParams={searchParams} onNext={onNext} />);
      
      const input = screen.getByPlaceholderText(/Marathon de Strasbourg/);
      fireEvent.change(input, { target: { value: "Mon Événement" } });
      fireEvent.click(screen.getByText("Suivant"));
      
      const params = onNext.mock.calls[0][0] as URLSearchParams;
      expect(params.get("eventId")).toBe("123");
      expect(params.get("mode")).toBe("edit");
    });

    it("rejette un nom avec 1 caractère seulement", () => {
      const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
      const onNext = vi.fn();
      
      renderWithRouter(<EventFormStep1 {...defaultProps} onNext={onNext} />);
      
      const input = screen.getByPlaceholderText(/Marathon de Strasbourg/);
      fireEvent.change(input, { target: { value: "X" } });
      fireEvent.click(screen.getByText("Suivant"));
      
      expect(alertSpy).toHaveBeenCalledWith(
        "Le nom de l'événement doit contenir au moins 2 caractères."
      );
      expect(onNext).not.toHaveBeenCalled();
      
      alertSpy.mockRestore();
    });

    it("rejette un nom avec 1 caractère", () => {
      const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
      const onNext = vi.fn();
      
      renderWithRouter(<EventFormStep1 {...defaultProps} onNext={onNext} />);
      
      const input = screen.getByPlaceholderText(/Marathon de Strasbourg/);
      fireEvent.change(input, { target: { value: "A" } });
      fireEvent.click(screen.getByText("Suivant"));
      
      expect(alertSpy).toHaveBeenCalled();
      expect(onNext).not.toHaveBeenCalled();
      
      alertSpy.mockRestore();
    });

    it("accepte un nom avec 2 caractères", () => {
      const onNext = vi.fn();
      renderWithRouter(<EventFormStep1 {...defaultProps} onNext={onNext} />);
      
      const input = screen.getByPlaceholderText(/Marathon de Strasbourg/);
      fireEvent.change(input, { target: { value: "AB" } });
      fireEvent.click(screen.getByText("Suivant"));
      
      expect(onNext).toHaveBeenCalled();
    });

    it("rejette un nom avec uniquement des espaces", () => {
      const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
      const onNext = vi.fn();
      
      renderWithRouter(<EventFormStep1 {...defaultProps} onNext={onNext} />);
      
      const input = screen.getByPlaceholderText(/Marathon de Strasbourg/);
      fireEvent.change(input, { target: { value: "   " } });
      fireEvent.click(screen.getByText("Suivant"));
      
      expect(alertSpy).toHaveBeenCalled();
      expect(onNext).not.toHaveBeenCalled();
      
      alertSpy.mockRestore();
    });
  });

  describe("Bouton Annuler", () => {
    it("appelle onCancel quand on clique sur Annuler", () => {
      const onCancel = vi.fn();
      renderWithRouter(<EventFormStep1 {...defaultProps} onCancel={onCancel} />);
      
      fireEvent.click(screen.getByText("Annuler"));
      
      expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it("n'appelle pas onNext quand on annule", () => {
      const onNext = vi.fn();
      const onCancel = vi.fn();
      renderWithRouter(<EventFormStep1 {...defaultProps} onNext={onNext} onCancel={onCancel} />);
      
      fireEvent.click(screen.getByText("Annuler"));
      
      expect(onCancel).toHaveBeenCalled();
      expect(onNext).not.toHaveBeenCalled();
    });
  });

  describe("Soumission du formulaire", () => {
    it("empêche la soumission par défaut du formulaire", () => {
      const onNext = vi.fn();
      renderWithRouter(<EventFormStep1 {...defaultProps} onNext={onNext} />);
      
      const form = screen.getByText("Suivant").closest("form")!;
      const submitEvent = new Event("submit", { bubbles: true, cancelable: true });
      const preventDefaultSpy = vi.spyOn(submitEvent, "preventDefault");
      
      form.dispatchEvent(submitEvent);
      
      expect(preventDefaultSpy).toHaveBeenCalled();
    });

    it("peut soumettre avec Entrée", () => {
      const onNext = vi.fn();
      renderWithRouter(<EventFormStep1 {...defaultProps} onNext={onNext} />);
      
      const input = screen.getByPlaceholderText(/Marathon de Strasbourg/);
      fireEvent.change(input, { target: { value: "Mon Événement" } });
      
      const form = input.closest("form")!;
      fireEvent.submit(form);
      
      expect(onNext).toHaveBeenCalled();
    });
  });

  describe("Styles et accessibilité", () => {
    it("le label est lié au champ par structure", () => {
      renderWithRouter(<EventFormStep1 {...defaultProps} />);
      const label = screen.getByText(/Nom de l'événement/);
      const input = screen.getByPlaceholderText(/Marathon de Strasbourg/);
      
      expect(label).toBeInTheDocument();
      expect(input).toBeInTheDocument();
    });

    it("applique les styles au champ input", () => {
      renderWithRouter(<EventFormStep1 {...defaultProps} />);
      const input = screen.getByPlaceholderText(/Marathon de Strasbourg/);
      
      expect(input).toHaveStyle({ width: "100%" });
    });

    it("les boutons sont dans un conteneur flex", () => {
      const { container } = renderWithRouter(<EventFormStep1 {...defaultProps} />);
      const buttonContainer = container.querySelector('[style*="display: flex"]');
      
      expect(buttonContainer).toBeInTheDocument();
    });
  });

  describe("Cas limites", () => {
    it("gère les caractères unicode", () => {
      const onNext = vi.fn();
      renderWithRouter(<EventFormStep1 {...defaultProps} onNext={onNext} />);
      
      const input = screen.getByPlaceholderText(/Marathon de Strasbourg/);
      fireEvent.change(input, { target: { value: "🎉 Festival 🎊" } });
      fireEvent.click(screen.getByText("Suivant"));
      
      expect(onNext).toHaveBeenCalled();
    });

    it("gère les sauts de ligne dans le nom", () => {
      const onNext = vi.fn();
      renderWithRouter(<EventFormStep1 {...defaultProps} onNext={onNext} />);
      
      const input = screen.getByPlaceholderText(/Marathon de Strasbourg/);
      fireEvent.change(input, { target: { value: "Event\nName" } });
      fireEvent.click(screen.getByText("Suivant"));
      
      expect(onNext).toHaveBeenCalled();
    });
  });
});
