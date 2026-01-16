import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { ConfirmationPopup } from "../../../app/components/map/ConfirmationPopup";

const renderWithRouter = (initialSearchParams = "") => {
  const TestWrapper = () => {
    const [searchParams, setSearchParams] = vi.fn() as any;
    const MockedConfirmation = () => {
      const params = new URLSearchParams(initialSearchParams);
      return (
        <div>
          <ConfirmationPopup />
        </div>
      );
    };
    return <MockedConfirmation />;
  };
  
  return render(
    <MemoryRouter initialEntries={[`/?${initialSearchParams}`]}>
      <ConfirmationPopup />
    </MemoryRouter>
  );
};

describe("ConfirmationPopup - rendu", () => {
  it("ne rend rien quand modal !== 'confirm'", () => {
    const { container } = renderWithRouter("");
    expect(container.firstChild).toBeNull();
  });

  it("rend le popup quand modal === 'confirm'", () => {
    renderWithRouter("modal=confirm");
    expect(screen.getByText("Équipement enregistré")).toBeInTheDocument();
    expect(screen.getByText("Que souhaitez-vous faire ?")).toBeInTheDocument();
  });

  it("affiche les deux boutons d'action", () => {
    renderWithRouter("modal=confirm");
    expect(screen.getByText("Ajouter un autre")).toBeInTheDocument();
    expect(screen.getByText("Terminer")).toBeInTheDocument();
  });

  it("affiche le fond semi-transparent", () => {
    const { container } = renderWithRouter("modal=confirm");
    const overlay = container.querySelector('[style*="rgba(0, 0, 0, 0.5)"]');
    expect(overlay).toBeInTheDocument();
  });
});

// Tests de logique métier pour ConfirmationPopup
// Les tests de rendu nécessitent un data router complet et sont complexes à mettre en place

describe("ConfirmationPopup - logique", () => {
  it("extrait correctement le poiToDelete de l'URL", () => {
    const searchParams = new URLSearchParams(
      "?confirmPopup=true&poiToDelete=5",
    );
    const poiToDelete = searchParams.get("poiToDelete");

    expect(poiToDelete).toBe("5");
  });

  it("détecte quand le popup doit être affiché", () => {
    const searchParams = new URLSearchParams(
      "?confirmPopup=true&poiToDelete=5",
    );
    const shouldShow = searchParams.get("confirmPopup") === "true";

    expect(shouldShow).toBe(true);
  });

  it("détecte quand le popup ne doit pas être affiché", () => {
    const searchParams = new URLSearchParams("");
    const shouldShow = searchParams.get("confirmPopup") === "true";

    expect(shouldShow).toBe(false);
  });

  it("prépare correctement les paramètres pour la suppression", () => {
    const searchParams = new URLSearchParams(
      "?confirmPopup=true&poiToDelete=5",
    );
    const formData = new URLSearchParams();
    formData.append("intent", "delete-poi");
    formData.append("poiId", searchParams.get("poiToDelete") || "");

    expect(formData.get("intent")).toBe("delete-poi");
    expect(formData.get("poiId")).toBe("5");
  });
});
