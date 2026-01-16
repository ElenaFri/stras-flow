import { describe, it, expect } from "vitest";
import { links } from "~/root";
import { render, screen } from "@testing-library/react";
import { Layout, ErrorBoundary } from "~/root";

describe("root.tsx", () => {
  describe("links function", () => {
    it("should return an array", () => {
      const result = links();
      expect(Array.isArray(result)).toBe(true);
    });

    it("should return empty array (offline mode)", () => {
      const result = links();
      expect(result.length).toBe(0);
    });
  });

  describe("ErrorBoundary component", () => {
    it("should render error message with Oops title", () => {
      const error = new Error("Test error");
      const { container } = render(<ErrorBoundary error={error} />);

      expect(screen.getByText("Oops!")).toBeInTheDocument();
      const main = container.querySelector("main");
      expect(main?.className).toContain("pt-16");
      expect(main?.className).toContain("container");
    });

    it("should render error details", () => {
      const error = new Error("Test error message");
      render(<ErrorBoundary error={error} />);

      expect(screen.getByText("Oops!")).toBeInTheDocument();
      const main = document.querySelector("main");
      expect(main).toBeInTheDocument();
    });

    it("should have proper main styling classes", () => {
      const error = new Error("Some error");
      const { container } = render(<ErrorBoundary error={error} />);

      const main = container.querySelector("main");
      expect(main).toBeInTheDocument();
      expect(main?.className).toMatch(/pt-16/);
      expect(main?.className).toMatch(/p-4/);
      expect(main?.className).toMatch(/container/);
      expect(main?.className).toMatch(/mx-auto/);
    });

    it("should render h1 and p elements", () => {
      const error = new Error("Test");
      const { container } = render(<ErrorBoundary error={error} />);

      const h1 = container.querySelector("h1");
      const p = container.querySelector("p");
      expect(h1).toBeInTheDocument();
      expect(p).toBeInTheDocument();
    });
  });
});
