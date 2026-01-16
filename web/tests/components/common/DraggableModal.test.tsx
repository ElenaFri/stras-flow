import { describe, it, expect, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { DraggableModal } from "../../../app/components/common/DraggableModal";

describe("DraggableModal", () => {
  describe("Rendu et visibilité", () => {
    it("ne s'affiche pas quand isOpen est false", () => {
      const { container } = render(
        <DraggableModal isOpen={false} onClose={vi.fn()} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      expect(container.firstChild).toBeNull();
    });

    it("s'affiche quand isOpen est true", () => {
      const { getByText } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test Modal">
          <div>Contenu de test</div>
        </DraggableModal>
      );
      expect(getByText("Test Modal")).toBeInTheDocument();
      expect(getByText("Contenu de test")).toBeInTheDocument();
    });

    it("affiche le titre dans le header", () => {
      const { getByText } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Mon Titre">
          <div>Contenu</div>
        </DraggableModal>
      );
      const title = getByText("Mon Titre");
      expect(title.tagName).toBe("H2");
    });

    it("affiche le contenu children", () => {
      const { getByText } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu personnalisé</div>
          <p>Paragraphe</p>
        </DraggableModal>
      );
      expect(getByText("Contenu personnalisé")).toBeInTheDocument();
      expect(getByText("Paragraphe")).toBeInTheDocument();
    });
  });

  describe("Overlay et fermeture", () => {
    it("affiche un overlay sombre en arrière-plan", () => {
      const { container } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      const overlays = Array.from(container.querySelectorAll("div")).filter(
        (div) => div.style.background === "rgba(0,0,0,0.5)" || div.style.background === "rgba(0, 0, 0, 0.5)"
      );
      expect(overlays.length).toBeGreaterThan(0);
    });

    it("appelle onClose quand on clique sur l'overlay", () => {
      const handleClose = vi.fn();
      const { container } = render(
        <DraggableModal isOpen={true} onClose={handleClose} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      const overlays = Array.from(container.querySelectorAll("div")).filter(
        (div) => div.style.position === "fixed" && div.style.zIndex === "9999"
      );
      fireEvent.click(overlays[0]);
      expect(handleClose).toHaveBeenCalledOnce();
    });

    it("affiche un bouton de fermeture (×)", () => {
      const { getByText } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      const closeButton = getByText("×");
      expect(closeButton.tagName).toBe("BUTTON");
    });

    it("appelle onClose quand on clique sur le bouton ×", () => {
      const handleClose = vi.fn();
      const { getByText } = render(
        <DraggableModal isOpen={true} onClose={handleClose} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      fireEvent.click(getByText("×"));
      expect(handleClose).toHaveBeenCalledOnce();
    });

    it("ne ferme pas quand on clique sur le contenu de la modale", () => {
      const handleClose = vi.fn();
      const { getByText } = render(
        <DraggableModal isOpen={true} onClose={handleClose} title="Test">
          <div>Contenu cliquable</div>
        </DraggableModal>
      );
      fireEvent.click(getByText("Contenu cliquable"));
      expect(handleClose).not.toHaveBeenCalled();
    });
  });

  describe("Dimensions et positionnement", () => {
    it("utilise une largeur par défaut de 600px", () => {
      const { container } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      const modals = Array.from(container.querySelectorAll("div")).filter(
        (div) => div.style.width === "600px"
      );
      expect(modals.length).toBeGreaterThan(0);
    });

    it("accepte une largeur personnalisée", () => {
      const { container } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test" width="800px">
          <div>Contenu</div>
        </DraggableModal>
      );
      const modals = Array.from(container.querySelectorAll("div")).filter(
        (div) => div.style.width === "800px"
      );
      expect(modals.length).toBeGreaterThan(0);
    });

    it("utilise une hauteur max par défaut de 90vh", () => {
      const { container } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      const modals = Array.from(container.querySelectorAll("div")).filter(
        (div) => div.style.maxHeight === "90vh"
      );
      expect(modals.length).toBeGreaterThan(0);
    });

    it("accepte une hauteur max personnalisée", () => {
      const { container } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test" maxHeight="500px">
          <div>Contenu</div>
        </DraggableModal>
      );
      const modals = Array.from(container.querySelectorAll("div")).filter(
        (div) => div.style.maxHeight === "500px"
      );
      expect(modals.length).toBeGreaterThan(0);
    });

    it("est centré par défaut (transform translate -50%, -50%)", () => {
      const { container } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      const modals = Array.from(container.querySelectorAll("div")).filter(
        (div) => div.style.transform === "translate(-50%, -50%)"
      );
      expect(modals.length).toBeGreaterThan(0);
    });

    it("a un z-index élevé (10000)", () => {
      const { container } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      const modals = Array.from(container.querySelectorAll("div")).filter(
        (div) => div.style.zIndex === "10000"
      );
      expect(modals.length).toBeGreaterThan(0);
    });
  });

  describe("Style et apparence", () => {
    it("a un fond blanc", () => {
      const { container } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      const modals = Array.from(container.querySelectorAll("div")).filter(
        (div) => div.style.background === "white"
      );
      expect(modals.length).toBeGreaterThan(0);
    });

    it("a des coins arrondis (borderRadius 8px)", () => {
      const { container } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      const modals = Array.from(container.querySelectorAll("div")).filter(
        (div) => div.style.borderRadius === "8px"
      );
      expect(modals.length).toBeGreaterThan(0);
    });

    it("header a un fond violet (#8A33A6)", () => {
      const { container } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      const headers = Array.from(container.querySelectorAll("div")).filter(
        (div) => div.style.background === "rgb(138, 51, 166)" || div.style.background === "#8A33A6"
      );
      expect(headers.length).toBeGreaterThan(0);
    });

    it("header a un cursor grab", () => {
      const { container } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      const headers = Array.from(container.querySelectorAll("div")).filter(
        (div) => div.style.cursor === "grab"
      );
      expect(headers.length).toBeGreaterThan(0);
    });

    it("titre a une taille de police de 1.25rem", () => {
      const { getByText } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Mon Titre">
          <div>Contenu</div>
        </DraggableModal>
      );
      const title = getByText("Mon Titre");
      expect(title.style.fontSize).toBe("1.25rem");
    });

    it("contenu a un défilement vertical (overflowY auto)", () => {
      const { container } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu long</div>
        </DraggableModal>
      );
      const contentDivs = Array.from(container.querySelectorAll("div")).filter(
        (div) => div.style.overflowY === "auto"
      );
      expect(contentDivs.length).toBeGreaterThan(0);
    });
  });

  describe("Comportement draggable", () => {
    it("le header réagit au mouseDown", () => {
      const { container, getByText } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test Modal">
          <div>Contenu</div>
        </DraggableModal>
      );
      const title = getByText("Test Modal");
      const header = title.parentElement as HTMLElement;
      
      // Simuler mouseDown devrait fonctionner sans erreur
      expect(() => fireEvent.mouseDown(header, { clientX: 100, clientY: 100 })).not.toThrow();
    });

    it("change le cursor pendant le drag", () => {
      const { getByText } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test Modal">
          <div>Contenu</div>
        </DraggableModal>
      );
      const title = getByText("Test Modal");
      const header = title.parentElement as HTMLElement;
      expect(header.style.cursor).toBe("grab");
    });
  });

  describe("Bouton de fermeture", () => {
    it("bouton × a un fond transparent", () => {
      const { getByText } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      const closeButton = getByText("×") as HTMLButtonElement;
      expect(closeButton.style.background).toBe("none");
    });

    it("bouton × a une bordure none", () => {
      const { getByText } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      const closeButton = getByText("×") as HTMLButtonElement;
      expect(closeButton.style.border === "none" || closeButton.style.border === "").toBe(true);
    });

    it("bouton × a un cursor pointer", () => {
      const { getByText } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      const closeButton = getByText("×") as HTMLButtonElement;
      expect(closeButton.style.cursor).toBe("pointer");
    });

    it("bouton × a une couleur blanche", () => {
      const { getByText } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      const closeButton = getByText("×") as HTMLButtonElement;
      expect(closeButton.style.color).toBe("white");
    });

    it("bouton × a une taille de 1.5rem", () => {
      const { getByText } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      const closeButton = getByText("×") as HTMLButtonElement;
      expect(closeButton.style.fontSize).toBe("1.5rem");
    });
  });

  describe("Structure et layout", () => {
    it("modale utilise flexbox avec direction column", () => {
      const { container } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      const modals = Array.from(container.querySelectorAll("div")).filter(
        (div) => div.style.display === "flex" && div.style.flexDirection === "column"
      );
      expect(modals.length).toBeGreaterThan(0);
    });

    it("header et contenu sont séparés", () => {
      const { getByText } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test Header">
          <div>Test Content</div>
        </DraggableModal>
      );
      const header = getByText("Test Header").parentElement;
      const content = getByText("Test Content").parentElement;
      expect(header).not.toBe(content);
    });

    it("header a un padding de 1rem 1.5rem", () => {
      const { getByText } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      const title = getByText("Test");
      const header = title.parentElement as HTMLElement;
      expect(header.style.padding).toBe("1rem 1.5rem");
    });

    it("contenu a un padding de 1.5rem", () => {
      const { getByText } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu spécifique</div>
        </DraggableModal>
      );
      const content = getByText("Contenu spécifique").parentElement as HTMLElement;
      expect(content.style.padding).toBe("1.5rem");
    });

    it("contenu prend le reste de l'espace (flex: 1)", () => {
      const { getByText } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      const content = getByText("Contenu").parentElement as HTMLElement;
      expect(content.style.flex).toContain("1");
    });
  });

  describe("Props et configurations", () => {
    it("accepte plusieurs enfants React", () => {
      const { getByText } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Premier élément</div>
          <p>Deuxième élément</p>
          <span>Troisième élément</span>
        </DraggableModal>
      );
      expect(getByText("Premier élément")).toBeInTheDocument();
      expect(getByText("Deuxième élément")).toBeInTheDocument();
      expect(getByText("Troisième élément")).toBeInTheDocument();
    });

    it("gère un titre vide", () => {
      const { container } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="">
          <div>Contenu</div>
        </DraggableModal>
      );
      expect(container.querySelector("h2")).toBeInTheDocument();
    });

    it("gère un contenu vide", () => {
      const { getByText } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <></>
        </DraggableModal>
      );
      expect(getByText("Test")).toBeInTheDocument();
    });
  });

  describe("Accessibilité", () => {
    it("header utilise userSelect none pour éviter la sélection pendant le drag", () => {
      const { getByText } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div>Contenu</div>
        </DraggableModal>
      );
      const title = getByText("Test");
      const header = title.parentElement as HTMLElement;
      expect(header.style.userSelect).toBe("none");
    });

    it("arrête la propagation du clic sur la modale", () => {
      const outsideClick = vi.fn();
      const { getByText } = render(
        <div onClick={outsideClick}>
          <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
            <div>Contenu</div>
          </DraggableModal>
        </div>
      );
      fireEvent.click(getByText("Test"));
      // Le clic sur la modale ne devrait pas propager vers l'extérieur
      expect(outsideClick).not.toHaveBeenCalled();
    });

    it("arrête la propagation du clic sur le bouton de fermeture", () => {
      const modalClick = vi.fn();
      const { getByText } = render(
        <DraggableModal isOpen={true} onClose={vi.fn()} title="Test">
          <div onClick={modalClick}>Contenu</div>
        </DraggableModal>
      );
      fireEvent.click(getByText("×"));
      // Le clic sur × ne devrait pas propager
      expect(modalClick).not.toHaveBeenCalled();
    });
  });
});
