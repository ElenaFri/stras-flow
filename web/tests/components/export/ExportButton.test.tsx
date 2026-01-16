import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { ExportButton } from "../../../app/components/export/ExportButton";

// Mock React Router hooks
vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useLoaderData: vi.fn(() => ({
      pois: [],
      events: [],
    })),
    useSearchParams: vi.fn(() => [new URLSearchParams(), vi.fn()]),
  };
});

// Mock xlsx-js-style avec factory function
vi.mock("xlsx-js-style", () => ({
  default: {
    writeFile: vi.fn(),
    utils: {
      aoa_to_sheet: vi.fn(() => ({})),
      book_new: vi.fn(() => ({ Sheets: {}, SheetNames: [] })),
      book_append_sheet: vi.fn(),
    },
  },
  writeFile: vi.fn(),
  utils: {
    aoa_to_sheet: vi.fn(() => ({})),
    book_new: vi.fn(() => ({ Sheets: {}, SheetNames: [] })),
    book_append_sheet: vi.fn(),
  },
}));

describe("ExportButton", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Rendu et apparence", () => {
    it("affiche le bouton d'export", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      expect(getByText("Exporter en Excel")).toBeInTheDocument();
    });

    it("affiche l'icône 📊", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      expect(getByText("📊")).toBeInTheDocument();
    });

    it("a un fond violet", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      const button = getByText("Exporter en Excel").closest("button") as HTMLButtonElement;
      expect(button.style.background).toContain("rgb(201, 151, 234)");
    });

    it("est positionné en bas à droite", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      const button = getByText("Exporter en Excel").closest("button") as HTMLButtonElement;
      expect(button.style.position).toBe("absolute");
      expect(button.style.bottom).toBe("80px");
      expect(button.style.right).toBe("20px");
    });

    it("a un z-index élevé", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      const button = getByText("Exporter en Excel").closest("button") as HTMLButtonElement;
      expect(button.style.zIndex).toBe("2000");
    });

    it("a des coins arrondis", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      const button = getByText("Exporter en Excel").closest("button") as HTMLButtonElement;
      expect(button.style.borderRadius).toBe("8px");
    });

    it("a une ombre portée", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      const button = getByText("Exporter en Excel").closest("button") as HTMLButtonElement;
      expect(button.style.boxShadow).toContain("rgba(0,0,0,0.3)");
    });
  });

  describe("Interactions hover", () => {
    it("change la couleur au survol", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      const button = getByText("Exporter en Excel").closest("button") as HTMLButtonElement;
      
      fireEvent.mouseEnter(button);
      expect(button.style.background).toContain("rgb(184, 123, 217)");
    });

    it("applique un scale au survol", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      const button = getByText("Exporter en Excel").closest("button") as HTMLButtonElement;
      
      fireEvent.mouseEnter(button);
      expect(button.style.transform).toBe("scale(1.05)");
    });

    it("restaure la couleur après le survol", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      const button = getByText("Exporter en Excel").closest("button") as HTMLButtonElement;
      
      fireEvent.mouseEnter(button);
      fireEvent.mouseLeave(button);
      expect(button.style.background).toContain("rgb(201, 151, 234)");
    });
  });

  describe("Clic et comportement", () => {
    it("est cliquable", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      const button = getByText("Exporter en Excel");
      
      expect(() => fireEvent.click(button)).not.toThrow();
    });

    it("a un cursor pointer", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      const button = getByText("Exporter en Excel").closest("button") as HTMLButtonElement;
      expect(button.style.cursor).toBe("pointer");
    });
  });

  describe("Style et mise en page", () => {
    it("utilise flexbox avec gap", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      const button = getByText("Exporter en Excel").closest("button") as HTMLButtonElement;
      expect(button.style.display).toBe("flex");
      expect(button.style.gap).toBe("8px");
    });

    it("centre les éléments verticalement", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      const button = getByText("Exporter en Excel").closest("button") as HTMLButtonElement;
      expect(button.style.alignItems).toBe("center");
    });

    it("a du padding", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      const button = getByText("Exporter en Excel").closest("button") as HTMLButtonElement;
      expect(button.style.padding).toBe("12px 20px");
    });

    it("a un texte en gras", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      const button = getByText("Exporter en Excel").closest("button") as HTMLButtonElement;
      expect(button.style.fontWeight).toBe("bold");
    });

    it("a une bordure none", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      const button = getByText("Exporter en Excel").closest("button") as HTMLButtonElement;
      expect(button.style.border || "none").toBe("none");
    });

    it("a une transition pour les animations", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      const button = getByText("Exporter en Excel").closest("button") as HTMLButtonElement;
      expect(button.style.transition).toContain("ease");
    });
  });

  describe("Props et données", () => {
    it("fonctionne avec des POIs vides", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      expect(getByText("Exporter en Excel")).toBeInTheDocument();
    });

    it("fonctionne avec des événements vides", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      expect(getByText("Exporter en Excel")).toBeInTheDocument();
    });
  });

  describe("Accessibilité", () => {
    it("est un élément button", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      const button = getByText("Exporter en Excel");
      expect(button.tagName).toBe("BUTTON");
    });

    it("a un texte descriptif", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      expect(getByText("Exporter en Excel")).toBeVisible();
    });
  });

  describe("Couleurs de la charte", () => {
    it("utilise le violet principal (#C997EA)", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      const button = getByText("Exporter en Excel").closest("button") as HTMLButtonElement;
      // RGB de #C997EA
      expect(button.style.background).toBe("rgb(201, 151, 234)");
    });

    it("utilise le violet hover (#B87BD9)", () => {
      const { getByText } = render(
        <MemoryRouter>
          <ExportButton />
        </MemoryRouter>
      );
      const button = getByText("Exporter en Excel").closest("button") as HTMLButtonElement;
      
      fireEvent.mouseEnter(button);
      // RGB de #B87BD9
      expect(button.style.background).toBe("rgb(184, 123, 217)");
    });
  });
});
