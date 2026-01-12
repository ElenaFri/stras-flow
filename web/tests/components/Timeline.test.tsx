import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { Timeline } from "../../app/components/Timeline";

describe("Timeline", () => {
  describe("Rendu initial", () => {
    it("affiche le composant Timeline sans erreur", () => {
      const { container } = render(<Timeline events={[]} />);
      expect(container.querySelector('[style*="position: relative"]')).toBeInTheDocument();
    });

    it("affiche la frise avec forme de flèche", () => {
      const { container } = render(<Timeline events={[]} />);
      // Vérifier qu'il y a bien des divs de mois
      expect(container.textContent).toBeTruthy();
    });

    it.skip("affiche 6 bandes de mois (3 avant, actuel, 2 après)", () => {
      // Test obsolète : la nouvelle Timeline affiche 4 segments basés sur rangeStart/rangeEnd
      const { container } = render(<Timeline events={[]} />);
      // Chercher les div de mois avec textTransform: capitalize
      const monthBands = Array.from(container.querySelectorAll("div")).filter(
        (div) => div.style.textTransform === "capitalize"
      );
      expect(monthBands.length).toBe(6);
    });

    it.skip("affiche les noms de mois en français et capitalisés", () => {
      // Test obsolète : la nouvelle Timeline affiche des jours, pas des noms de mois
      const { container } = render(<Timeline events={[]} />);
      const monthNames = [
        "janvier", "février", "mars", "avril", "mai", "juin",
        "juillet", "août", "septembre", "octobre", "novembre", "décembre"
      ];
      const textContent = container.textContent?.toLowerCase() || "";
      // Au moins un mois devrait être présent
      const hasMonth = monthNames.some(month => textContent.includes(month));
      expect(hasMonth).toBe(true);
    });
  });

  describe("Alternance des couleurs de mois", () => {
    it("alterne les couleurs violet (#C997EA) et gris (#737373)", () => {
      const { container } = render(<Timeline events={[]} />);
      const monthBands = Array.from(container.querySelectorAll("div")).filter(
        (div) => div.style.textTransform === "capitalize"
      );
      
      const colors = monthBands.map(band => band.style.backgroundColor);
      const hasViolet = colors.some(c => c === "rgb(201, 151, 234)"); // #C997EA
      const hasGray = colors.some(c => c === "rgb(115, 115, 115)"); // #737373
      
      expect(hasViolet).toBe(true);
      expect(hasGray).toBe(true);
    });

    it.skip("applique une opacité réduite (0.4) aux mois passés", () => {
      // Test obsolète : la nouvelle Timeline ne distingue plus les mois passés
      const { container } = render(<Timeline events={[]} />);
      const monthBands = Array.from(container.querySelectorAll("div")).filter(
        (div) => div.style.textTransform === "capitalize"
      );
      
      // Certains mois devraient avoir opacity 0.4 (passés), d'autres 1 (présent/futur)
      const opacities = monthBands.map(band => parseFloat(band.style.opacity));
      const hasReduced = opacities.some(o => o === 0.4);
      const hasFull = opacities.some(o => o === 1);
      
      expect(hasReduced).toBe(true);
      expect(hasFull).toBe(true);
    });
  });

  describe("Affichage des événements", () => {
    it("affiche un événement dans la plage visible", () => {
      const now = new Date();
      const eventDate = new Date(now.getFullYear(), now.getMonth(), 15);
      const events = [
        { id: 1, title: "Test Event", startDate: eventDate.toISOString() }
      ];
      
      const { container } = render(<Timeline events={events} />);
      const markers = container.querySelectorAll(".event-marker");
      expect(markers.length).toBe(1);
    });

    it.skip("affiche plusieurs événements", () => {
      const now = new Date();
      const event1Date = new Date(now.getFullYear(), now.getMonth() - 1, 10);
      const event2Date = new Date(now.getFullYear(), now.getMonth(), 15);
      const event3Date = new Date(now.getFullYear(), now.getMonth() + 1, 20);
      
      const events = [
        { id: 1, title: "Event 1", startDate: event1Date.toISOString() },
        { id: 2, title: "Event 2", startDate: event2Date.toISOString() },
        { id: 3, title: "Event 3", startDate: event3Date.toISOString() }
      ];
      
      const { container } = render(<Timeline events={events} />);
      const markers = container.querySelectorAll(".event-marker");
      expect(markers.length).toBe(3);
    });

    it.skip("n'affiche pas les événements hors de la plage visible (trop anciens)", () => {
      const now = new Date();
      const oldEventDate = new Date(now.getFullYear(), now.getMonth() - 6, 1);
      const events = [
        { id: 1, title: "Old Event", startDate: oldEventDate.toISOString() }
      ];
      
      const { container } = render(<Timeline events={events} />);
      const markers = container.querySelectorAll(".event-marker");
      expect(markers.length).toBe(0);
    });

    it.skip("n'affiche pas les événements hors de la plage visible (trop futurs)", () => {
      const now = new Date();
      const futureEventDate = new Date(now.getFullYear(), now.getMonth() + 6, 1);
      const events = [
        { id: 1, title: "Future Event", startDate: futureEventDate.toISOString() }
      ];
      
      const { container } = render(<Timeline events={events} />);
      const markers = container.querySelectorAll(".event-marker");
      expect(markers.length).toBe(0);
    });
  });

  describe("Marqueurs d'événements", () => {
    it.skip("affiche un marqueur circulaire doré (#FFD700)", () => {
      const now = new Date();
      const eventDate = new Date(now.getFullYear(), now.getMonth(), 15);
      const events = [
        { id: 1, title: "Test Event", startDate: eventDate.toISOString() }
      ];
      
      const { container } = render(<Timeline events={events} />);
      const marker = container.querySelector(".event-marker") as HTMLElement;
      // Vérifier que c'est une couleur dorée (peut être rgb(255, 215, 0) ou gold)
      const bgColor = marker?.style.backgroundColor;
      expect(bgColor === "rgb(255, 215, 0)" || bgColor === "gold").toBe(true);
      expect(marker?.style.borderRadius).toBe("50%");
    });

    it("applique une bordure blanche au marqueur", () => {
      const now = new Date();
      const eventDate = new Date(now.getFullYear(), now.getMonth(), 15);
      const events = [
        { id: 1, title: "Test Event", startDate: eventDate.toISOString() }
      ];
      
      const { container } = render(<Timeline events={events} />);
      const marker = container.querySelector(".event-marker") as HTMLElement;
      expect(marker?.style.border).toBe("2px solid white");
    });

    it("applique un cursor pointer au marqueur", () => {
      const now = new Date();
      const eventDate = new Date(now.getFullYear(), now.getMonth(), 15);
      const events = [
        { id: 1, title: "Test Event", startDate: eventDate.toISOString() }
      ];
      
      const { container } = render(<Timeline events={events} />);
      const marker = container.querySelector(".event-marker") as HTMLElement;
      expect(marker?.style.cursor).toBe("pointer");
    });

    it("applique une ombre portée au marqueur", () => {
      const now = new Date();
      const eventDate = new Date(now.getFullYear(), now.getMonth(), 15);
      const events = [
        { id: 1, title: "Test Event", startDate: eventDate.toISOString() }
      ];
      
      const { container } = render(<Timeline events={events} />);
      const marker = container.querySelector(".event-marker") as HTMLElement;
      expect(marker?.style.boxShadow).toContain("2px 4px");
    });
  });

  describe("Tooltips des événements", () => {
    it.skip("affiche un tooltip avec le titre de l'événement", () => {
      const now = new Date();
      const eventDate = new Date(now.getFullYear(), now.getMonth(), 15);
      const events = [
        { id: 1, title: "Mon Événement", startDate: eventDate.toISOString() }
      ];
      
      const { container } = render(<Timeline events={events} />);
      const tooltip = container.querySelector(".event-tooltip");
      expect(tooltip?.textContent).toContain("Mon Événement");
    });

    it.skip("affiche la date de l'événement dans le tooltip", () => {
      const now = new Date();
      const eventDate = new Date(now.getFullYear(), now.getMonth(), 15);
      const events = [
        { id: 1, title: "Test Event", startDate: eventDate.toISOString() }
      ];
      
      const { container } = render(<Timeline events={events} />);
      const tooltip = container.querySelector(".event-tooltip");
      const formattedDate = eventDate.toLocaleDateString("fr-FR");
      expect(tooltip?.textContent).toContain(formattedDate);
    });

    it("tooltip est initialement invisible (opacity: 0)", () => {
      const now = new Date();
      const eventDate = new Date(now.getFullYear(), now.getMonth(), 15);
      const events = [
        { id: 1, title: "Test Event", startDate: eventDate.toISOString() }
      ];
      
      const { container } = render(<Timeline events={events} />);
      const tooltip = container.querySelector(".event-tooltip") as HTMLElement;
      expect(tooltip?.style.opacity).toBe("0");
    });

    it("tooltip a une transition pour l'apparition", () => {
      const now = new Date();
      const eventDate = new Date(now.getFullYear(), now.getMonth(), 15);
      const events = [
        { id: 1, title: "Test Event", startDate: eventDate.toISOString() }
      ];
      
      const { container } = render(<Timeline events={events} />);
      const tooltip = container.querySelector(".event-tooltip") as HTMLElement;
      expect(tooltip?.style.transition).toContain("opacity");
    });

    it.skip("tooltip a une flèche pointant vers le bas", () => {
      const now = new Date();
      const eventDate = new Date(now.getFullYear(), now.getMonth(), 15);
      const events = [
        { id: 1, title: "Test Event", startDate: eventDate.toISOString() }
      ];
      
      const { container } = render(<Timeline events={events} />);
      const tooltip = container.querySelector(".event-tooltip");
      expect(tooltip).toBeInTheDocument();
      // La flèche est un enfant du tooltip avec borderTop
      const allDivs = tooltip?.querySelectorAll("div") || [];
      const hasArrow = Array.from(allDivs).some(div => 
        div.style.borderTop.includes("solid")
      );
      expect(hasArrow).toBe(true);
    });
  });

  describe("Positionnement des événements", () => {
    it.skip("positionne l'événement au centre du mois actuel", () => {
      const now = new Date();
      const eventDate = new Date(now.getFullYear(), now.getMonth(), 15);
      const events = [
        { id: 1, title: "Test Event", startDate: eventDate.toISOString() }
      ];
      
      const { container } = render(<Timeline events={events} />);
      const marker = container.querySelector(".event-marker");
      const parent = marker?.parentElement;
      expect(parent?.style.position).toBe("absolute");
      expect(parent?.style.top).toBe("50%");
      expect(parent?.style.transform).toContain("translate");
    });

    it.skip("positionne correctement plusieurs événements à des dates différentes", () => {
      const now = new Date();
      const event1Date = new Date(now.getFullYear(), now.getMonth() - 1, 10);
      const event2Date = new Date(now.getFullYear(), now.getMonth() + 1, 20);
      
      const events = [
        { id: 1, title: "Event 1", startDate: event1Date.toISOString() },
        { id: 2, title: "Event 2", startDate: event2Date.toISOString() }
      ];
      
      const { container } = render(<Timeline events={events} />);
      const markers = container.querySelectorAll(".event-marker");
      const positions = Array.from(markers).map(m => 
        parseFloat(m.parentElement?.style.left || "0")
      );
      
      // Les positions doivent être différentes
      expect(positions[0]).not.toBe(positions[1]);
      // Les positions doivent être dans l'ordre (event1 < event2)
      expect(positions[0]).toBeLessThan(positions[1]);
    });
  });

  describe("Gestion des événements vides", () => {
    it("gère un tableau d'événements vide", () => {
      const { container } = render(<Timeline events={[]} />);
      const markers = container.querySelectorAll(".event-marker");
      expect(markers.length).toBe(0);
    });

    it.skip("affiche quand même les mois avec tableau vide", () => {
      const { container } = render(<Timeline events={[]} />);
      const monthBands = Array.from(container.querySelectorAll("div")).filter(
        (div) => div.style.textTransform === "capitalize"
      );
      expect(monthBands.length).toBe(6);
    });
  });

  describe("Dimensions et mise en page", () => {
    it.skip("définit une hauteur de 100px", () => {
      const { container } = render(<Timeline events={[]} />);
      const mainDiv = container.firstChild as HTMLElement;
      expect(mainDiv.style.height).toBe("100px");
    });

    it.skip("définit une marge en bas", () => {
      const { container } = render(<Timeline events={[]} />);
      const mainDiv = container.firstChild as HTMLElement;
      expect(mainDiv.style.marginBottom).toBe("1rem");
    });

    it.skip("réserve un espace à droite pour la flèche", () => {
      const { container } = render(<Timeline events={[]} />);
      const mainDiv = container.firstChild as HTMLElement;
      expect(mainDiv.style.paddingRight).toBe("20px");
    });

    it.skip("conteneur de frise prend toute la hauteur et largeur", () => {
      const { container } = render(<Timeline events={[]} />);
      // Vérifier la structure globale
      const mainDiv = container.firstChild as HTMLElement;
      expect(mainDiv).toBeInTheDocument();
      expect(mainDiv.style.position).toBe("relative");
    });
  });

  describe("Z-index et superposition", () => {
    it.skip("événements ont un z-index élevé (200)", () => {
      const now = new Date();
      const eventDate = new Date(now.getFullYear(), now.getMonth(), 15);
      const events = [
        { id: 1, title: "Test Event", startDate: eventDate.toISOString() }
      ];
      
      const { container } = render(<Timeline events={events} />);
      const marker = container.querySelector(".event-marker");
      const parent = marker?.parentElement as HTMLElement;
      expect(parseInt(parent?.style.zIndex || "0")).toBe(200);
    });

    it("tooltip a un z-index élevé (1000)", () => {
      const now = new Date();
      const eventDate = new Date(now.getFullYear(), now.getMonth(), 15);
      const events = [
        { id: 1, title: "Test Event", startDate: eventDate.toISOString() }
      ];
      
      const { container } = render(<Timeline events={events} />);
      const tooltip = container.querySelector(".event-tooltip") as HTMLElement;
      expect(tooltip?.style.zIndex).toBe("1000");
    });
  });

  describe("Bordures et séparations", () => {
    it.skip("ajoute une bordure à droite des bandes de mois (sauf dernière)", () => {
      const { container } = render(<Timeline events={[]} />);
      const monthBands = Array.from(container.querySelectorAll("div")).filter(
        (div) => div.style.textTransform === "capitalize"
      );
      
      // Les 5 premières bandes doivent avoir une bordure
      const firstFive = monthBands.slice(0, 5);
      firstFive.forEach(band => {
        expect(band.style.borderRight).toContain("rgba(255, 255, 255, 0.2)");
      });
      
      // La dernière ne doit pas avoir de bordure (ou chaîne vide)
      const lastBand = monthBands[5];
      expect(lastBand.style.borderRight === "none" || lastBand.style.borderRight === "").toBe(true);
    });
  });

  describe("Gestion des cas limites", () => {
    it("gère un événement exactement au début du mois actuel", () => {
      const now = new Date();
      const eventDate = new Date(now.getFullYear(), now.getMonth(), 1);
      const events = [
        { id: 1, title: "First Day Event", startDate: eventDate.toISOString() }
      ];
      
      const { container } = render(<Timeline events={events} />);
      const markers = container.querySelectorAll(".event-marker");
      expect(markers.length).toBe(1);
    });

    it("gère un événement exactement à la fin du mois actuel", () => {
      const now = new Date();
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      const events = [
        { id: 1, title: "Last Day Event", startDate: lastDay.toISOString() }
      ];
      
      const { container } = render(<Timeline events={events} />);
      const markers = container.querySelectorAll(".event-marker");
      expect(markers.length).toBe(1);
    });

    it("gère des événements avec des IDs variés", () => {
      const now = new Date();
      const eventDate = new Date(now.getFullYear(), now.getMonth(), 15);
      const events = [
        { id: 999, title: "High ID Event", startDate: eventDate.toISOString(), equipmentColor: "#FF0000", equipmentShape: "circle" as const },
        { id: 1, title: "Low ID Event", startDate: eventDate.toISOString(), equipmentColor: "#00FF00", equipmentShape: "square" as const }
      ];
      
      const { container } = render(<Timeline events={events} />);
      const markers = container.querySelectorAll(".event-marker");
      expect(markers.length).toBe(2);
    });
  });
});
