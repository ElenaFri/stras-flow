import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PlacementModeButton } from "../../../app/components/map/PlacementModeButton";
import { BrowserRouter } from "react-router";

describe("PlacementModeButton", () => {
  it("affiche le bouton de mode placement", () => {
    window.history.pushState({}, "", "/map?eventId=1");

    render(
      <BrowserRouter>
        <PlacementModeButton />
      </BrowserRouter>,
    );

    expect(screen.getByTitle(/Activer le mode placement/i)).toBeInTheDocument();
  });

  it("affiche l'icône de plus par défaut", () => {
    window.history.pushState({}, "", "/map?eventId=1");

    render(
      <BrowserRouter>
        <PlacementModeButton />
      </BrowserRouter>,
    );

    const button = screen.getByTitle(/Activer le mode placement/i);
    expect(button.textContent).toBe("➕");
  });

  it("affiche toujours le même icône mais change le titre et la rotation", () => {
    window.history.pushState({}, "", "/map?eventId=1&mode=placement");

    render(
      <BrowserRouter>
        <PlacementModeButton />
      </BrowserRouter>,
    );

    expect(
      screen.getByTitle(/Désactiver le mode placement/i),
    ).toBeInTheDocument();
    const button = screen.getByTitle(/Désactiver le mode placement/i);
    expect(button.textContent).toBe("➕");
  });

  it("est positionné en haut à droite", () => {
    window.history.pushState({}, "", "/map?eventId=1");

    const { container } = render(
      <BrowserRouter>
        <PlacementModeButton />
      </BrowserRouter>,
    );

    const link = container.querySelector("a");
    const style = window.getComputedStyle(link!.parentElement!);

    expect(style.position).toBe("absolute");
  });

  it("ne s'affiche pas sans eventId", () => {
    window.history.pushState({}, "", "/map");

    const { container } = render(
      <BrowserRouter>
        <PlacementModeButton />
      </BrowserRouter>,
    );

    expect(container.firstChild).toBeNull();
  });

  it("génère le bon lien pour activer le mode placement", () => {
    window.history.pushState({}, "", "/map?eventId=1");

    const { container } = render(
      <BrowserRouter>
        <PlacementModeButton />
      </BrowserRouter>,
    );

    const link = container.querySelector("a");
    expect(link?.getAttribute("href")).toContain("mode=placement");
  });

  it("génère le bon lien pour désactiver le mode placement", () => {
    window.history.pushState({}, "", "/map?eventId=1&mode=placement");

    const { container } = render(
      <BrowserRouter>
        <PlacementModeButton />
      </BrowserRouter>,
    );

    const link = container.querySelector("a");
    expect(link?.getAttribute("href")).not.toContain("mode=placement");
  });

  it("préserve les autres paramètres lors du toggle", () => {
    window.history.pushState({}, "", "/map?eventId=1&zoom=15");

    const { container } = render(
      <BrowserRouter>
        <PlacementModeButton />
      </BrowserRouter>,
    );

    const link = container.querySelector("a");
    expect(link?.getAttribute("href")).toContain("eventId=1");
    expect(link?.getAttribute("href")).toContain("zoom=15");
  });

  it("applique une rotation quand le mode placement est actif", () => {
    window.history.pushState({}, "", "/map?eventId=1&mode=placement");

    const { container } = render(
      <BrowserRouter>
        <PlacementModeButton />
      </BrowserRouter>,
    );

    const link = container.querySelector("a");
    expect(link?.style.transform).toContain("rotate(45deg)");
  });

  it("n'applique pas de rotation en mode normal", () => {
    window.history.pushState({}, "", "/map?eventId=1");

    const { container } = render(
      <BrowserRouter>
        <PlacementModeButton />
      </BrowserRouter>,
    );

    const link = container.querySelector("a");
    expect(link?.style.transform).toContain("rotate(0deg)");
  });

  it("conserve l'eventId dans le lien", () => {
    window.history.pushState({}, "", "/map?eventId=123");

    const { container } = render(
      <BrowserRouter>
        <PlacementModeButton />
      </BrowserRouter>,
    );

    const link = container.querySelector("a");
    expect(link?.getAttribute("href")).toContain("eventId=123");
  });

  it("applique les bons styles au conteneur", () => {
    window.history.pushState({}, "", "/map?eventId=1");

    const { container } = render(
      <BrowserRouter>
        <PlacementModeButton />
      </BrowserRouter>,
    );

    const wrapper = container.querySelector("div");
    expect(wrapper).toHaveStyle({ position: "absolute" });
  });

  it("utilise l'icône ➕ dans tous les cas", () => {
    window.history.pushState({}, "", "/map?eventId=1&mode=placement");

    render(
      <BrowserRouter>
        <PlacementModeButton />
      </BrowserRouter>,
    );

    const button = screen.getByTitle(/Désactiver le mode placement/i);
    expect(button.textContent).toBe("➕");
  });
});
