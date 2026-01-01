import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { Form } from "react-router";
import Home, { meta, clientLoader, clientAction } from "~/routes/home";

// Mock React Router
vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    redirect: vi.fn((path: string) => {
      throw new Error(`Redirect to ${path}`);
    }),
    Form: ({ children, method }: any) => (
      <form method={method}>{children}</form>
    ),
  };
});

describe("home.tsx", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    vi.clearAllMocks();
  });

  describe("meta function", () => {
    it("should return meta tags with title and description", () => {
      const result = meta({} as any);
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(2);
      expect(result[0]).toHaveProperty("title");
      expect(result[0].title).toContain("Stras' Flow");
      expect(result[1]).toHaveProperty("name", "description");
    });
  });

  describe("clientLoader", () => {
    it("should redirect if already authenticated", async () => {
      sessionStorage.setItem("authenticated", "true");

      await expect(clientLoader()).rejects.toThrow("Redirect to /projectSelection");
    });

    it("should return hasPassword true if password exists", async () => {
      localStorage.setItem("app_password_hash", "somehash");

      const result = await clientLoader();
      expect(result).toEqual({ hasPassword: true, error: null });
    });

    it("should return hasPassword false if no password exists", async () => {
      const result = await clientLoader();
      expect(result).toEqual({ hasPassword: false, error: null });
    });
  });

  describe("clientAction", () => {
    it("should be defined and callable", () => {
      expect(clientAction).toBeDefined();
      expect(typeof clientAction).toBe("function");
    });
  });

  describe("Home component", () => {
    it("should render login form with password input", () => {
      const loaderData = { hasPassword: true, error: null };
      const { container } = render(<Home loaderData={loaderData} />);

      expect(screen.getByText("Stras' Flow")).toBeInTheDocument();
      const passwordInput = container.querySelector('input[name="password"]');
      expect(passwordInput).toBeInTheDocument();
    });

    it("should render first-time password setup", () => {
      const loaderData = { hasPassword: false, error: null };
      const { container } = render(<Home loaderData={loaderData} />);

      expect(screen.getByText(/Veuillez saisir un mot de passe/i)).toBeInTheDocument();
      const isFirstTime = container.querySelector('input[name="isFirstTime"]');
      expect(isFirstTime).toHaveAttribute("value", "true");
    });

    it("should display error message when present", () => {
      const actionData = {
        hasPassword: true,
        error: "Mot de passe incorrect",
      };
      render(<Home actionData={actionData} loaderData={null} />);

      expect(screen.getByText("Mot de passe incorrect")).toBeInTheDocument();
    });

    it("should render logo and title", () => {
      const loaderData = { hasPassword: true, error: null };
      const { container } = render(<Home loaderData={loaderData} />);

      const logo = container.querySelector('img[alt="Stras\' Flow Logo"]');
      expect(logo).toBeInTheDocument();
      expect(screen.getByText("Stras' Flow")).toBeInTheDocument();
    });

    it("should have password input with minimum length", () => {
      const loaderData = { hasPassword: true, error: null };
      const { container } = render(<Home loaderData={loaderData} />);

      const passwordInput = container.querySelector('input[name="password"]');
      expect(passwordInput).toHaveAttribute("type", "password");
      expect(passwordInput).toHaveAttribute("minlength", "6");
      expect(passwordInput).toHaveAttribute("required");
    });

    it("should render hidden isFirstTime input", () => {
      const loaderData = { hasPassword: false, error: null };
      const { container } = render(<Home loaderData={loaderData} />);

      const hiddenInput = container.querySelector(
        'input[name="isFirstTime"]'
      );
      expect(hiddenInput).toBeInTheDocument();
      expect(hiddenInput).toHaveAttribute("value", "true");
    });

    it("should render submit button", () => {
      const loaderData = { hasPassword: true, error: null };
      render(<Home loaderData={loaderData} />);

      expect(screen.getByText("Se connecter")).toBeInTheDocument();
    });

    it("should render create button for first time", () => {
      const loaderData = { hasPassword: false, error: null };
      render(<Home loaderData={loaderData} />);

      expect(screen.getByText("Créer et se connecter")).toBeInTheDocument();
    });
  });
});
