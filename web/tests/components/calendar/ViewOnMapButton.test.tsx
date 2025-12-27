import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { BrowserRouter } from "react-router";
import { ViewOnMapButton } from "~/components/shared/ViewOnMapButton";

describe("ViewOnMapButton", () => {
  it("should render button with correct link", () => {
    render(
      <BrowserRouter>
        <ViewOnMapButton lat={48.5} lon={7.5} />
      </BrowserRouter>
    );

    const link = screen.getByRole("link", { name: /voir sur la carte/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", "/map?lat=48.5&lon=7.5&zoom=19");
  });

  it("should use custom zoom level", () => {
    render(
      <BrowserRouter>
        <ViewOnMapButton lat={48.5} lon={7.5} zoom={15} />
      </BrowserRouter>
    );

    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/map?lat=48.5&lon=7.5&zoom=15");
  });

  it("should handle negative coordinates", () => {
    render(
      <BrowserRouter>
        <ViewOnMapButton lat={-12.5} lon={-45.3} />
      </BrowserRouter>
    );

    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/map?lat=-12.5&lon=-45.3&zoom=19");
  });

  it("should have correct button text", () => {
    render(
      <BrowserRouter>
        <ViewOnMapButton lat={48.5} lon={7.5} />
      </BrowserRouter>
    );

    expect(screen.getByText(/Voir sur la carte/i)).toBeInTheDocument();
  });
});
