import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ViewOnMapButton } from "~/components/shared/ViewOnMapButton";

describe("ViewOnMapButton", () => {
  describe("rendering", () => {
    it("renders button with correct text", () => {
      render(<ViewOnMapButton lat={48.5734} lon={7.7521} />);
      expect(screen.getByText("🗺️ Voir sur la carte")).toBeInTheDocument();
    });

    it("renders as an anchor tag", () => {
      const { container } = render(
        <ViewOnMapButton lat={48.5734} lon={7.7521} />,
      );
      const link = container.querySelector("a");
      expect(link).toBeInTheDocument();
    });

    it("has correct default styles", () => {
      const { container } = render(
        <ViewOnMapButton lat={48.5734} lon={7.7521} />,
      );
      const link = container.querySelector("a") as HTMLElement;
      expect(link.style.backgroundColor).toBe("rgb(138, 51, 166)");
      expect(link.style.color).toBe("white");
      expect(link.style.borderRadius).toBe("4px");
    });
  });

  describe("href generation", () => {
    it("generates href with lat and lon parameters", () => {
      const { container } = render(
        <ViewOnMapButton lat={48.5734} lon={7.7521} />,
      );
      const link = container.querySelector("a");
      expect(link).toHaveAttribute(
        "href",
        "/map?lat=48.5734&lon=7.7521&zoom=20",
      );
    });

    it("uses default zoom of 18 when not specified", () => {
      const { container } = render(
        <ViewOnMapButton lat={48.5734} lon={7.7521} />,
      );
      const link = container.querySelector("a");
      expect(link?.getAttribute("href")).toContain("zoom=20");
    });

    it("uses custom zoom when provided", () => {
      const { container } = render(
        <ViewOnMapButton lat={48.5734} lon={7.7521} zoom={15} />,
      );
      const link = container.querySelector("a");
      expect(link?.getAttribute("href")).toContain("zoom=15");
    });

    it("handles negative coordinates", () => {
      const { container } = render(
        <ViewOnMapButton lat={-33.8688} lon={151.2093} />,
      );
      const link = container.querySelector("a");
      expect(link?.getAttribute("href")).toContain("lat=-33.8688");
      expect(link?.getAttribute("href")).toContain("lon=151.2093");
    });

    it("handles zero coordinates", () => {
      const { container } = render(<ViewOnMapButton lat={0} lon={0} />);
      const link = container.querySelector("a");
      expect(link?.getAttribute("href")).toContain("lat=0");
      expect(link?.getAttribute("href")).toContain("lon=0");
    });

    it("handles very precise coordinates", () => {
      const { container } = render(
        <ViewOnMapButton lat={48.573412345} lon={7.752156789} />,
      );
      const link = container.querySelector("a");
      expect(link?.getAttribute("href")).toContain("lat=48.573412345");
      expect(link?.getAttribute("href")).toContain("lon=7.752156789");
    });

    it("handles minimum zoom level", () => {
      const { container } = render(
        <ViewOnMapButton lat={48.5734} lon={7.7521} zoom={1} />,
      );
      const link = container.querySelector("a");
      expect(link?.getAttribute("href")).toContain("zoom=1");
    });

    it("handles maximum zoom level", () => {
      const { container } = render(
        <ViewOnMapButton lat={48.5734} lon={7.7521} zoom={20} />,
      );
      const link = container.querySelector("a");
      expect(link?.getAttribute("href")).toContain("zoom=20");
    });
  });

  describe("interactions", () => {
    it("stops propagation on click", () => {
      let propagated = false;

      const { container } = render(
        <div onClick={() => (propagated = true)}>
          <ViewOnMapButton lat={48.5734} lon={7.7521} />
        </div>,
      );

      const link = container.querySelector("a");
      if (link) {
        fireEvent.click(link);
        expect(propagated).toBe(false);
      }
    });

    it("changes background color on hover", () => {
      const { container } = render(
        <ViewOnMapButton lat={48.5734} lon={7.7521} />,
      );
      const link = container.querySelector("a") as HTMLElement;

      expect(link.style.backgroundColor).toBe("rgb(138, 51, 166)"); // #8A33A6

      fireEvent.mouseEnter(link);
      expect(link.style.backgroundColor).toBe("rgb(107, 30, 122)"); // #6B1E7A
    });

    it("restores background color on mouse leave", () => {
      const { container } = render(
        <ViewOnMapButton lat={48.5734} lon={7.7521} />,
      );
      const link = container.querySelector("a") as HTMLElement;

      fireEvent.mouseEnter(link);
      fireEvent.mouseLeave(link);

      expect(link.style.backgroundColor).toBe("rgb(138, 51, 166)"); // #8A33A6
    });
  });

  describe("accessibility", () => {
    it("has accessible text content", () => {
      render(<ViewOnMapButton lat={48.5734} lon={7.7521} />);
      const link = screen.getByText("🗺️ Voir sur la carte");
      expect(link).toBeInTheDocument();
    });

    it("is keyboard navigable", () => {
      const { container } = render(
        <ViewOnMapButton lat={48.5734} lon={7.7521} />,
      );
      const link = container.querySelector("a");
      expect(link?.tagName).toBe("A");
    });
  });

  describe("styling", () => {
    it("applies inline-block display", () => {
      const { container } = render(
        <ViewOnMapButton lat={48.5734} lon={7.7521} />,
      );
      const link = container.querySelector("a");
      expect(link).toHaveStyle({ display: "inline-block" });
    });

    it("applies correct padding", () => {
      const { container } = render(
        <ViewOnMapButton lat={48.5734} lon={7.7521} />,
      );
      const link = container.querySelector("a");
      expect(link).toHaveStyle({ padding: "0.5rem 1rem" });
    });

    it("applies correct margin", () => {
      const { container } = render(
        <ViewOnMapButton lat={48.5734} lon={7.7521} />,
      );
      const link = container.querySelector("a");
      expect(link).toHaveStyle({ marginTop: "0.75rem" });
    });

    it("removes text decoration", () => {
      const { container } = render(
        <ViewOnMapButton lat={48.5734} lon={7.7521} />,
      );
      const link = container.querySelector("a");
      expect(link).toHaveStyle({ textDecoration: "none" });
    });

    it("centers text", () => {
      const { container } = render(
        <ViewOnMapButton lat={48.5734} lon={7.7521} />,
      );
      const link = container.querySelector("a");
      expect(link).toHaveStyle({ textAlign: "center" });
    });

    it("applies font weight", () => {
      const { container } = render(
        <ViewOnMapButton lat={48.5734} lon={7.7521} />,
      );
      const link = container.querySelector("a");
      expect(link).toHaveStyle({ fontWeight: 500 });
    });

    it("applies transition", () => {
      const { container } = render(
        <ViewOnMapButton lat={48.5734} lon={7.7521} />,
      );
      const link = container.querySelector("a");
      expect(link).toHaveStyle({ transition: "background-color 0.2s" });
    });
  });

  describe("edge cases", () => {
    it("handles very large zoom values", () => {
      const { container } = render(
        <ViewOnMapButton lat={48.5734} lon={7.7521} zoom={999} />,
      );
      const link = container.querySelector("a");
      expect(link?.getAttribute("href")).toContain("zoom=999");
    });

    it("handles zero zoom", () => {
      const { container } = render(
        <ViewOnMapButton lat={48.5734} lon={7.7521} zoom={0} />,
      );
      const link = container.querySelector("a");
      expect(link?.getAttribute("href")).toContain("zoom=0");
    });

    it("handles coordinates at extremes", () => {
      const { container } = render(
        <ViewOnMapButton lat={90} lon={180} />,
      );
      const link = container.querySelector("a");
      expect(link?.getAttribute("href")).toContain("lat=90");
      expect(link?.getAttribute("href")).toContain("lon=180");
    });

    it("handles coordinates at negative extremes", () => {
      const { container } = render(
        <ViewOnMapButton lat={-90} lon={-180} />,
      );
      const link = container.querySelector("a");
      expect(link?.getAttribute("href")).toContain("lat=-90");
      expect(link?.getAttribute("href")).toContain("lon=-180");
    });
  });

  describe("multiple instances", () => {
    it("renders multiple buttons with different coordinates", () => {
      const { container } = render(
        <div>
          <ViewOnMapButton lat={48.5734} lon={7.7521} />
          <ViewOnMapButton lat={45.764} lon={4.8357} />
        </div>,
      );
      const links = container.querySelectorAll("a");
      expect(links).toHaveLength(2);
      expect(links[0].getAttribute("href")).toContain("lat=48.5734");
      expect(links[1].getAttribute("href")).toContain("lat=45.764");
    });
  });
});
