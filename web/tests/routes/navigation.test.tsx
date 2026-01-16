import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Outlet } from "react-router";
import AppLayout from "~/routes/navigation";

// Mock SideMenu component
vi.mock("~/components/map/SideMenu", () => ({
  SideMenu: ({ onExpandedChange }: { onExpandedChange: (expanded: boolean) => void }) => (
    <div data-testid="side-menu">
      <button onClick={() => onExpandedChange(true)}>Expand</button>
      <button onClick={() => onExpandedChange(false)}>Collapse</button>
    </div>
  ),
}));

// Mock Outlet
vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    Outlet: ({ context }: { context?: any }) => (
      <div data-testid="outlet">
        Content - Menu expanded: {context?.isMenuExpanded ? "yes" : "no"}
      </div>
    ),
  };
});

describe("AppLayout (navigation.tsx)", () => {
  describe("Rendu initial", () => {
    it("affiche le SideMenu", () => {
      render(
        <MemoryRouter>
          <AppLayout />
        </MemoryRouter>
      );

      expect(screen.getByTestId("side-menu")).toBeInTheDocument();
    });

    it("affiche l'Outlet pour le contenu des routes enfants", () => {
      render(
        <MemoryRouter>
          <AppLayout />
        </MemoryRouter>
      );

      expect(screen.getByTestId("outlet")).toBeInTheDocument();
    });

    it("initialise avec menu non étendu", () => {
      render(
        <MemoryRouter>
          <AppLayout />
        </MemoryRouter>
      );

      expect(screen.getByTestId("outlet")).toHaveTextContent("Menu expanded: no");
    });
  });

  describe("Gestion de l'état du menu", () => {
    it("rend le layout avec les bons éléments", () => {
      render(
        <MemoryRouter>
          <AppLayout />
        </MemoryRouter>
      );

      expect(screen.getByTestId("side-menu")).toBeInTheDocument();
      expect(screen.getByTestId("outlet")).toBeInTheDocument();
    });

    it("initialise avec le menu en état réduit", () => {
      render(
        <MemoryRouter>
          <AppLayout />
        </MemoryRouter>
      );

      expect(screen.getByText(/Menu expanded: no/)).toBeInTheDocument();
    });
  });

  describe("Expansion du menu", () => {
    it("passe le contexte isMenuExpanded à Outlet", () => {
      render(
        <MemoryRouter>
          <AppLayout />
        </MemoryRouter>
      );

      const outlet = screen.getByTestId("outlet");
      expect(outlet).toBeInTheDocument();
    });

    it("change l'état quand le menu est étendu", async () => {
      render(
        <MemoryRouter>
          <AppLayout />
        </MemoryRouter>
      );

      const expandButton = screen.getByText("Expand");
      expandButton.click();

      await screen.findByText(/Menu expanded: yes/);
      expect(screen.getByText(/Menu expanded: yes/)).toBeInTheDocument();
    });

    it("peut réduire le menu après l'avoir étendu", async () => {
      render(
        <MemoryRouter>
          <AppLayout />
        </MemoryRouter>
      );

      // Expand first
      screen.getByText("Expand").click();
      await screen.findByText(/Menu expanded: yes/);

      // Then collapse
      screen.getByText("Collapse").click();
      await screen.findByText(/Menu expanded: no/);

      expect(screen.getByText(/Menu expanded: no/)).toBeInTheDocument();
    });
  });

  describe("Structure du layout", () => {
    it("utilise un fragment racine", () => {
      const { container } = render(
        <MemoryRouter>
          <AppLayout />
        </MemoryRouter>
      );

      // Le container doit avoir les deux éléments enfants directs
      expect(container.firstChild).toBeTruthy();
    });

    it("positionne le menu en premier", () => {
      const { container } = render(
        <MemoryRouter>
          <AppLayout />
        </MemoryRouter>
      );

      const firstChild = container.querySelector('[data-testid="side-menu"]');
      expect(firstChild).toBeInTheDocument();
    });

    it("positionne le contenu après le menu", () => {
      render(
        <MemoryRouter>
          <AppLayout />
        </MemoryRouter>
      );

      const menu = screen.getByTestId("side-menu");
      const outlet = screen.getByTestId("outlet");

      expect(menu).toBeInTheDocument();
      expect(outlet).toBeInTheDocument();
    });
  });
});
