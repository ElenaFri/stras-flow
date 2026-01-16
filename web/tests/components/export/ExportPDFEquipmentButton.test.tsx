import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { BrowserRouter } from "react-router";
import { ExportPDFEquipmentButton } from "~/components/export/ExportPDFEquipmentButton";

// Wrapper avec BrowserRouter
const renderWithRouter = (component: React.ReactElement) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

describe("ExportPDFEquipmentButton", () => {
  it("should render export button", () => {
    renderWithRouter(<ExportPDFEquipmentButton />);

    expect(screen.getByText("Imprimer")).toBeInTheDocument();
  });

  it("should display PDF icon", () => {
    renderWithRouter(<ExportPDFEquipmentButton />);

    expect(screen.getByText("📄")).toBeInTheDocument();
  });

  it("should be enabled by default", () => {
    renderWithRouter(<ExportPDFEquipmentButton />);

    const button = screen.getByRole("button");
    expect(button).not.toBeDisabled();
  });

  it("should have correct positioning styles", () => {
    renderWithRouter(<ExportPDFEquipmentButton />);

    const button = screen.getByRole("button");
    expect(button).toHaveStyle({
      position: "absolute",
      bottom: "80px",
      right: "220px",
    });
  });

  it("should have purple background", () => {
    renderWithRouter(<ExportPDFEquipmentButton />);

    const button = screen.getByRole("button");
    expect(button).toHaveStyle({
      background: "#C997EA",
    });
  });

  it("should accept mapInstance prop", () => {
    const mockMapInstance = { zoom: 10 };
    renderWithRouter(<ExportPDFEquipmentButton mapInstance={mockMapInstance} />);

    expect(screen.getByRole("button")).toBeInTheDocument();
  });

  it("should have high z-index for overlay", () => {
    renderWithRouter(<ExportPDFEquipmentButton />);

    const button = screen.getByRole("button");
    expect(button).toHaveStyle({
      zIndex: 2000,
    });
  });
});
