import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PlacementIndicator } from "../../../app/components/map/PlacementIndicator";

describe("PlacementIndicator", () => {
  describe("Messages par défaut", () => {
    it("affiche le message pour placement d'équipement", () => {
      render(<PlacementIndicator isWaitingForCoordinates={true} />);
      expect(
        screen.getByText(/Cliquez sur la carte pour placer l'équipement/i),
      ).toBeInTheDocument();
    });

    it("affiche le message pour création de POI", () => {
      render(<PlacementIndicator isWaitingForCoordinates={false} />);
      expect(
        screen.getByText(
          /Cliquez sur la carte pour créer un point à sécuriser/i,
        ),
      ).toBeInTheDocument();
    });

    it("affiche l'aide pour annulation avec Échap", () => {
      render(<PlacementIndicator isWaitingForCoordinates={true} />);
      expect(
        screen.getByText(/Appuyez sur Échap pour annuler/i),
      ).toBeInTheDocument();
    });
  });

  describe("Messages personnalisés", () => {
    it("affiche un message personnalisé", () => {
      render(
        <PlacementIndicator
          isWaitingForCoordinates={false}
          message="Message personnalisé"
        />,
      );
      expect(screen.getByText("Message personnalisé")).toBeInTheDocument();
    });

    it("utilise le message personnalisé au lieu du message par défaut", () => {
      render(
        <PlacementIndicator
          isWaitingForCoordinates={true}
          message="Action spéciale"
        />,
      );
      expect(screen.getByText("Action spéciale")).toBeInTheDocument();
      expect(
        screen.queryByText(/placer l'équipement/i),
      ).not.toBeInTheDocument();
    });
  });

  describe("Types d'indicateur", () => {
    it('utilise le type "info" par défaut', () => {
      const { container } = render(
        <PlacementIndicator isWaitingForCoordinates={true} />,
      );
      const indicator = container.firstChild as HTMLElement;
      // Vérifie rgb(216, 181, 30) qui correspond à #D8B51E
      expect(indicator.style.background).toBe("rgb(216, 181, 30)");
    });

    it('applique le style "success"', () => {
      const { container } = render(
        <PlacementIndicator
          isWaitingForCoordinates={false}
          type="success"
          message="Succès"
        />,
      );
      const indicator = container.firstChild as HTMLElement;
      // Vérifie rgb(76, 175, 80) qui correspond à #4CAF50
      expect(indicator.style.background).toBe("rgb(76, 175, 80)");
      expect(indicator.style.color).toBe("white");
    });

    it("n'affiche pas l'aide Échap en mode success", () => {
      render(
        <PlacementIndicator
          isWaitingForCoordinates={true}
          type="success"
          message="Succès"
        />,
      );
      expect(screen.queryByText(/Échap/i)).not.toBeInTheDocument();
    });

    it("affiche l'aide Échap en mode info", () => {
      render(<PlacementIndicator isWaitingForCoordinates={true} type="info" />);
      expect(screen.getByText(/Échap/i)).toBeInTheDocument();
    });
  });

  describe("Rendu et style", () => {
    it("rend un conteneur avec position absolute", () => {
      const { container } = render(
        <PlacementIndicator isWaitingForCoordinates={true} />,
      );
      const indicator = container.firstChild as HTMLElement;
      expect(indicator.style.position).toBe("absolute");
    });

    it("centre l'indicateur horizontalement", () => {
      const { container } = render(
        <PlacementIndicator isWaitingForCoordinates={true} />,
      );
      const indicator = container.firstChild as HTMLElement;
      expect(indicator.style.left).toBe("50%");
    });

    it("positionne l'indicateur en bas", () => {
      const { container } = render(
        <PlacementIndicator isWaitingForCoordinates={true} />,
      );
      const indicator = container.firstChild as HTMLElement;
      expect(indicator.style.bottom).toBe("20px");
    });

    it("applique un z-index élevé", () => {
      const { container } = render(
        <PlacementIndicator isWaitingForCoordinates={true} />,
      );
      const indicator = container.firstChild as HTMLElement;
      expect(indicator.style.zIndex).toBe("2000");
    });

    it("applique des bords arrondis", () => {
      const { container } = render(
        <PlacementIndicator isWaitingForCoordinates={true} />,
      );
      const indicator = container.firstChild as HTMLElement;
      expect(indicator.style.borderRadius).toBe("20px");
    });

    it("applique une transition pour l'animation", () => {
      const { container } = render(
        <PlacementIndicator isWaitingForCoordinates={true} />,
      );
      const indicator = container.firstChild as HTMLElement;
      expect(indicator.style.transition).toBe("all 0.3s ease");
    });

    it("applique un style flex avec direction column", () => {
      const { container } = render(
        <PlacementIndicator isWaitingForCoordinates={true} />,
      );
      const indicator = container.firstChild as HTMLElement;
      expect(indicator.style.display).toBe("flex");
      expect(indicator.style.flexDirection).toBe("column");
      expect(indicator.style.alignItems).toBe("center");
    });

    it("applique un padding différent selon le type", () => {
      const { container: container1 } = render(
        <PlacementIndicator isWaitingForCoordinates={true} type="info" />,
      );
      const indicator1 = container1.firstChild as HTMLElement;
      expect(indicator1.style.padding).toBe("10px 20px");

      const { container: container2 } = render(
        <PlacementIndicator isWaitingForCoordinates={true} type="success" />,
      );
      const indicator2 = container2.firstChild as HTMLElement;
      expect(indicator2.style.padding).toBe("8px 16px");
    });

    it("applique une taille de police différente selon le type", () => {
      const { container: container1 } = render(
        <PlacementIndicator isWaitingForCoordinates={true} type="info" />,
      );
      const indicator1 = container1.firstChild as HTMLElement;
      expect(indicator1.style.fontSize).toBe("14px");

      const { container: container2 } = render(
        <PlacementIndicator isWaitingForCoordinates={true} type="success" />,
      );
      const indicator2 = container2.firstChild as HTMLElement;
      expect(indicator2.style.fontSize).toBe("13px");
    });

    it("applique un fontWeight différent selon le type", () => {
      const { container: container1 } = render(
        <PlacementIndicator isWaitingForCoordinates={true} type="info" />,
      );
      const indicator1 = container1.firstChild as HTMLElement;
      expect(indicator1.style.fontWeight).toBe("bold");

      const { container: container2 } = render(
        <PlacementIndicator isWaitingForCoordinates={true} type="success" />,
      );
      const indicator2 = container2.firstChild as HTMLElement;
      expect(indicator2.style.fontWeight).toBe("500");
    });

    it("applique une couleur de texte différente selon le type", () => {
      const { container: container1 } = render(
        <PlacementIndicator isWaitingForCoordinates={true} type="info" />,
      );
      const indicator1 = container1.firstChild as HTMLElement;
      expect(indicator1.style.color).toBe("black");

      const { container: container2 } = render(
        <PlacementIndicator isWaitingForCoordinates={true} type="success" />,
      );
      const indicator2 = container2.firstChild as HTMLElement;
      expect(indicator2.style.color).toBe("white");
    });

    it("applique un gap de 4px entre les éléments flex", () => {
      const { container } = render(
        <PlacementIndicator isWaitingForCoordinates={true} />,
      );
      const indicator = container.firstChild as HTMLElement;
      expect(indicator.style.gap).toBe("4px");
    });

    it("utilise un message différent selon isWaitingForCoordinates", () => {
      render(<PlacementIndicator isWaitingForCoordinates={true} />);
      expect(screen.getByText(/placer l'équipement/)).toBeInTheDocument();
    });

    it("affiche le message pour création de POI quand isWaitingForCoordinates=false", () => {
      render(<PlacementIndicator isWaitingForCoordinates={false} />);
      expect(screen.getByText(/créer un point/)).toBeInTheDocument();
    });
  });
});
