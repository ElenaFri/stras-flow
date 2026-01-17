import { describe, it, expect, vi } from "vitest";
import { links } from "~/root";
import { render, screen } from "@testing-library/react";
import { Layout, ErrorBoundary } from "~/root";

// Mock isRouteErrorResponse
vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    isRouteErrorResponse: (error: any) => {
      return error && typeof error.status === "number";
    },
  };
});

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

  describe("Layout component", () => {
    // Layout component requires HydratedRouter context, tested via integration tests
    it("should be a function", () => {
      expect(typeof Layout).toBe("function");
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

    it("should render 404 error when RouteError with status 404", () => {
      const error = { status: 404, statusText: "Not Found" };
      render(<ErrorBoundary error={error as any} />);

      expect(screen.getByText("404")).toBeInTheDocument();
      expect(screen.getByText("The requested page could not be found.")).toBeInTheDocument();
    });

    it("should render generic error for RouteError with non-404 status", () => {
      const error = { status: 500, statusText: "Internal Server Error" };
      render(<ErrorBoundary error={error as any} />);

      expect(screen.getByText("Error")).toBeInTheDocument();
      expect(screen.getByText("Internal Server Error")).toBeInTheDocument();
    });

    it("should use default message when RouteError has no statusText", () => {
      const error = { status: 403 };
      render(<ErrorBoundary error={error as any} />);

      expect(screen.getByText("Error")).toBeInTheDocument();
      expect(screen.getByText("An unexpected error occurred.")).toBeInTheDocument();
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
