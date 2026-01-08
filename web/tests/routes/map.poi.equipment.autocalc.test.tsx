import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import EquipmentModal from "~/routes/map.poi.$poiId.equipment";

// Mock du contexte parent
const mockContext = {
  equipmentTypes: [
    {
      id: 1,
      name: "Barrières Vauban",
      sizes: ["2m"],
    },
    {
      id: 2,
      name: "Véhicules",
      sizes: ["8m", "9.35m", "11m"],
    },
    {
      id: 3,
      name: "Blocs de béton",
      sizes: ["0.6x0.6x1m", "0.6x0.6x2.5m"],
    },
  ],
  pois: [
    {
      id: 1,
      name: "Place de l'église",
      lat: 48.5734,
      lon: 7.7507,
    },
  ],
};

// Mock navigate function
const mockNavigate = vi.fn();

// Mock useOutletContext
vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useOutletContext: () => mockContext,
    useNavigate: () => mockNavigate,
  };
});

// Helper pour créer un router avec EquipmentModal
function createTestRouter() {
  return createMemoryRouter(
    [
      {
        path: "/map/poi/:poiId/equipment",
        element: <EquipmentModal />,
      },
    ],
    {
      initialEntries: ["/map/poi/1/equipment"],
    }
  );
}

describe("EquipmentModal - Auto Calculation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should display auto calculation checkbox", () => {
    const router = createTestRouter();
    render(<RouterProvider router={router} />);

    const autoCalcCheckbox = screen.getByLabelText(/calcul auto/i);
    expect(autoCalcCheckbox).toBeInTheDocument();
    expect(autoCalcCheckbox).not.toBeChecked();
  });

  it("should show width field when auto calc is enabled", () => {
    const router = createTestRouter();
    render(<RouterProvider router={router} />);

    // La largeur ne devrait pas être visible initialement
    expect(screen.queryByPlaceholderText(/largeur en mètres/i)).not.toBeInTheDocument();

    // Cocher "Calcul auto"
    const autoCalcCheckbox = screen.getByLabelText(/calcul auto/i);
    fireEvent.click(autoCalcCheckbox);

    // Maintenant la largeur devrait être visible
    const widthInput = screen.getByPlaceholderText(/largeur en mètres \(ex: 4\)/i);
    expect(widthInput).toBeInTheDocument();
  });

  it("should disable elements field when auto calc is enabled", () => {
    const router = createTestRouter();
    render(<RouterProvider router={router} />);

    // Le nombre d'éléments devrait être visible et activé initialement
    const elementsInput = screen.getAllByDisplayValue("1").find(
      (el) => el.getAttribute("type") === "number" && el.getAttribute("min") === "1"
    ) as HTMLInputElement;
    expect(elementsInput).toBeInTheDocument();
    expect(elementsInput).not.toBeDisabled();

    // Cocher "Calcul auto"
    const autoCalcCheckbox = screen.getByLabelText(/calcul auto/i);
    fireEvent.click(autoCalcCheckbox);

    // Le nombre d'éléments devrait être désactivé
    expect(elementsInput).toBeDisabled();
  });

  it("should update width value", () => {
    const router = createTestRouter();
    render(<RouterProvider router={router} />);

    // Cocher "Calcul auto"
    const autoCalcCheckbox = screen.getByLabelText(/calcul auto/i);
    fireEvent.click(autoCalcCheckbox);

    // Saisir une largeur
    const widthInput = screen.getByPlaceholderText(/largeur en mètres \(ex: 4\)/i) as HTMLInputElement;
    fireEvent.change(widthInput, { target: { value: "4" } });

    expect(widthInput.value).toBe("4");
  });

  it("should show help text when auto calculation is enabled", () => {
    const router = createTestRouter();
    render(<RouterProvider router={router} />);
    
    // Avant d'activer le calcul auto, les textes d'aide ne sont pas visibles
    expect(
      screen.queryByText(/Le nombre sera calculé automatiquement après avoir tracé la ligne/i)
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Si spécifié, calcule aussi les équipements latéraux nécessaires/i)
    ).not.toBeInTheDocument();

    // Cocher "Calcul auto"
    const autoCalcCheckbox = screen.getByLabelText(/calcul auto/i);
    fireEvent.click(autoCalcCheckbox);

    // Les textes d'aide devraient maintenant être visibles
    expect(
      screen.getByText(/Le nombre sera calculé automatiquement après avoir tracé la ligne/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Si spécifié, calcule aussi les équipements latéraux nécessaires/i)
    ).toBeInTheDocument();
  });

  it("should include auto calc params in URL when placing on map", () => {
    const router = createTestRouter();
    render(<RouterProvider router={router} />);

    // Sélectionner un type d'équipement
    const typeSelect = screen.getByRole("combobox");
    fireEvent.change(typeSelect, { target: { value: "barrieres_vauban" } });

    // Cocher "Calcul auto"
    const autoCalcCheckbox = screen.getByLabelText(/calcul auto/i);
    fireEvent.click(autoCalcCheckbox);

    // Saisir une largeur
    const widthInput = screen.getByPlaceholderText(/largeur en mètres \(ex: 4\)/i);
    fireEvent.change(widthInput, { target: { value: "4" } });

    // Cliquer sur "Placer sur la carte"
    const placeButton = screen.getByRole("button", { name: /placer sur la carte/i });
    fireEvent.click(placeButton);

    // Vérifier que navigate a été appelé avec les bons paramètres
    expect(mockNavigate).toHaveBeenCalled();
    const callArgs = mockNavigate.mock.calls[0][0];
    expect(callArgs).toContain("eqAutoCalc=true");
    expect(callArgs).toContain("eqWidth=4");
    expect(callArgs).toContain("eqSize=2m");
  });

  it("should enable place button when auto calc is enabled", () => {
    const router = createTestRouter();
    render(<RouterProvider router={router} />);

    // Sélectionner un type d'équipement
    const typeSelect = screen.getByRole("combobox");
    fireEvent.change(typeSelect, { target: { value: "barrieres_vauban" } });

    // Cocher "Calcul auto"
    const autoCalcCheckbox = screen.getByLabelText(/calcul auto/i);
    fireEvent.click(autoCalcCheckbox);

    // Le bouton devrait être activé même si elements n'est pas saisi
    const placeButton = screen.getByRole("button", {
      name: /placer sur la carte/i,
    }) as HTMLButtonElement;
    expect(placeButton).not.toBeDisabled();
  });

  it("should reset width when auto calc is disabled", () => {
    const router = createTestRouter();
    render(<RouterProvider router={router} />);

    // Cocher "Calcul auto"
    const autoCalcCheckbox = screen.getByLabelText(/calcul auto/i);
    fireEvent.click(autoCalcCheckbox);

    // Saisir une largeur
    const widthInput = screen.getByPlaceholderText(/largeur en mètres \(ex: 4\)/i);
    fireEvent.change(widthInput, { target: { value: "4" } });

    // Décocher "Calcul auto"
    fireEvent.click(autoCalcCheckbox);

    // La largeur ne devrait plus être visible
    expect(screen.queryByPlaceholderText(/largeur en mètres \(ex: 4\)/i)).not.toBeInTheDocument();
  });
});
