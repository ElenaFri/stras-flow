import { describe, it, expect, vi, beforeEach } from "vitest";
import { ActionButton } from "~/components/staff/ActionButton";
import { render, screen, fireEvent } from "@testing-library/react";

describe("ActionButton", () => {
  const mockOnClick = vi.fn();

  beforeEach(() => {
    mockOnClick.mockClear();
  });

  it("should render button with title", () => {
    render(
      <ActionButton onClick={mockOnClick} title="Modifier" emoji="✏️" />
    );

    expect(screen.getByTitle("Modifier")).toBeInTheDocument();
  });

  it("should call onClick when clicked", () => {
    render(
      <ActionButton onClick={mockOnClick} title="Supprimer" emoji="🗑️" />
    );

    const button = screen.getByRole("button");
    fireEvent.click(button);

    expect(mockOnClick).toHaveBeenCalledTimes(1);
  });

  it("should be disabled when disabled prop is true", () => {
    render(
      <ActionButton
        onClick={mockOnClick}
        label="Disabled"
        emoji="❌"
        disabled={true}
      />
    );

    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
  });

  it("should not call onClick when disabled", () => {
    render(
      <ActionButton
        onClick={mockOnClick}
        title="Disabled"
        emoji="❌"
        disabled={true}
      />
    );

    const button = screen.getByRole("button");
    fireEvent.click(button);

    expect(mockOnClick).not.toHaveBeenCalled();
  });

  it("should render with custom emoji", () => {
    render(
      <ActionButton onClick={mockOnClick} title="Custom" emoji="🚀" />
    );

    expect(screen.getByText("🚀")).toBeInTheDocument();
  });

  it("should apply reduced opacity when disabled", () => {
    const { container } = render(
      <ActionButton
        onClick={mockOnClick}
        title="Test"
        emoji="🔧"
        disabled={true}
      />
    );

    expect(container.innerHTML).toContain("opacity: 0.5");
  });
});
