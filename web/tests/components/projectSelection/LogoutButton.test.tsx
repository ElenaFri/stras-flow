import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { LogoutButton } from "~/components/projectSelection/LogoutButton";

describe("LogoutButton", () => {
  it("should render logout button with text", () => {
    render(<LogoutButton onLogout={vi.fn()} />);

    expect(screen.getByText("Déconnexion")).toBeInTheDocument();
  });

  it("should call onLogout when clicked", () => {
    const onLogout = vi.fn();
    render(<LogoutButton onLogout={onLogout} />);

    const button = screen.getByRole("button", { name: /déconnexion/i });
    button.click();

    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  it("should have correct title attribute", () => {
    render(<LogoutButton onLogout={vi.fn()} />);

    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("title", "Déconnexion");
  });

  it("should have fixed positioning styles", () => {
    render(<LogoutButton onLogout={vi.fn()} />);

    const button = screen.getByRole("button");
    expect(button).toHaveStyle({
      position: "fixed",
      top: "20px",
      right: "20px",
    });
  });

  it("should have correct background color", () => {
    render(<LogoutButton onLogout={vi.fn()} />);

    const button = screen.getByRole("button");
    expect(button).toHaveStyle({
      background: "#D8B51E",
    });
  });

  it("should have high z-index for overlay", () => {
    render(<LogoutButton onLogout={vi.fn()} />);

    const button = screen.getByRole("button");
    expect(button).toHaveStyle({
      zIndex: 1000,
    });
  });
});
