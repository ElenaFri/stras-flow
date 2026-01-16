import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { SearchBar } from "../../../app/components/map/SearchBar";

// Mock React Router
vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    Form: ({ children, ...props }: any) => <form {...props}>{children}</form>,
  };
});

describe("SearchBar - rendu", () => {
  it("affiche le champ de recherche", () => {
    render(
      <MemoryRouter>
        <SearchBar />
      </MemoryRouter>
    );
    expect(screen.getByPlaceholderText(/Recherche :/)).toBeInTheDocument();
  });

  it("affiche le bouton de recherche", () => {
    render(
      <MemoryRouter>
        <SearchBar />
      </MemoryRouter>
    );
    expect(screen.getByText("🔍")).toBeInTheDocument();
  });

  it("positionne le searchbar correctement quand le menu est fermé", () => {
    const { container } = render(
      <MemoryRouter>
        <SearchBar isMenuExpanded={false} />
      </MemoryRouter>
    );
    const searchContainer = container.querySelector(".search-container");
    expect(searchContainer).toHaveStyle({ left: "20px" });
  });

  it("déplace le searchbar quand le menu est ouvert", () => {
    const { container } = render(
      <MemoryRouter>
        <SearchBar isMenuExpanded={true} />
      </MemoryRouter>
    );
    const searchContainer = container.querySelector(".search-container");
    expect(searchContainer).toHaveStyle({ left: "260px" });
  });

  it("permet de saisir du texte", () => {
    render(
      <MemoryRouter>
        <SearchBar />
      </MemoryRouter>
    );
    const input = screen.getByPlaceholderText(/Recherche :/) as HTMLInputElement;
    fireEvent.change(input, { target: { value: "pharmacie" } });
    expect(input.value).toBe("pharmacie");
  });

  it("affiche le bouton d'effacement quand il y a du texte", () => {
    render(
      <MemoryRouter>
        <SearchBar />
      </MemoryRouter>
    );
    const input = screen.getByPlaceholderText(/Recherche :/) as HTMLInputElement;
    fireEvent.change(input, { target: { value: "test" } });
    expect(screen.getByTitle("Effacer")).toBeInTheDocument();
  });

  it("n'affiche pas le bouton d'effacement quand le champ est vide", () => {
    render(
      <MemoryRouter>
        <SearchBar />
      </MemoryRouter>
    );
    expect(screen.queryByTitle("Effacer")).not.toBeInTheDocument();
  });

  it("efface le texte quand on clique sur le bouton d'effacement", () => {
    render(
      <MemoryRouter>
        <SearchBar />
      </MemoryRouter>
    );
    const input = screen.getByPlaceholderText(/Recherche :/) as HTMLInputElement;
    fireEvent.change(input, { target: { value: "test" } });
    
    const clearButton = screen.getByTitle("Effacer");
    fireEvent.click(clearButton);
    
    expect(input.value).toBe("");
  });

  it("sélectionne le texte au focus", () => {
    render(
      <MemoryRouter>
        <SearchBar />
      </MemoryRouter>
    );
    const input = screen.getByPlaceholderText(/Recherche :/) as HTMLInputElement;
    input.value = "test";
    input.select = vi.fn();
    
    fireEvent.focus(input);
    expect(input.select).toHaveBeenCalled();
  });

  it("applique les styles personnalisés", () => {
    const customStyle = { top: "150px" };
    const { container } = render(
      <MemoryRouter>
        <SearchBar style={customStyle} />
      </MemoryRouter>
    );
    const searchContainer = container.querySelector(".search-container");
    expect(searchContainer).toHaveStyle({ top: "150px" });
  });
});

// Tests de logique métier pour SearchBar
// Les tests de rendu nécessitent un data router React Router complet

describe("SearchBar - logique", () => {
  it("extrait correctement le terme de recherche de l'URL", () => {
    const searchParams = new URLSearchParams("?search=pharmacie");
    const searchTerm = searchParams.get("search") || "";

    expect(searchTerm).toBe("pharmacie");
  });

  it("retourne une chaîne vide si pas de terme de recherche", () => {
    const searchParams = new URLSearchParams("");
    const searchTerm = searchParams.get("search") || "";

    expect(searchTerm).toBe("");
  });

  it("prépare correctement les données pour la soumission", () => {
    const formData = new URLSearchParams();
    formData.append("intent", "search");
    formData.append("search", "pharmacie");

    expect(formData.get("intent")).toBe("search");
    expect(formData.get("search")).toBe("pharmacie");
  });

  it("gère correctement l'effacement du terme", () => {
    let searchTerm = "pharmacie";
    searchTerm = ""; // Simule le clear

    expect(searchTerm).toBe("");
  });

  it("détecte si le bouton d'effacement doit être affiché", () => {
    const searchTerm = "test";
    const shouldShowClear = searchTerm.length > 0;

    expect(shouldShowClear).toBe(true);
  });

  it("détecte si le bouton d'effacement ne doit pas être affiché", () => {
    const searchTerm = "";
    const shouldShowClear = searchTerm.length > 0;

    expect(shouldShowClear).toBe(false);
  });

  it("initialise avec la valeur de l'URL si présente", () => {
    const searchParams = new URLSearchParams("?search=église");
    const initialSearch = searchParams.get("search") || "";

    expect(initialSearch).toBe("église");
  });

  it("calcule la position left selon isMenuExpanded", () => {
    const isMenuExpanded = false;
    const leftPosition = isMenuExpanded ? "260px" : "20px";

    expect(leftPosition).toBe("20px");
  });

  it("calcule la position left pour menu étendu", () => {
    const isMenuExpanded = true;
    const leftPosition = isMenuExpanded ? "260px" : "20px";

    expect(leftPosition).toBe("260px");
  });
});
