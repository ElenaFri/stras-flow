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

  it("should change background color on mouse enter", () => {
    render(
      <ActionButton onClick={mockOnClick} title="Test" emoji="🔧" />
    );

    const button = screen.getByRole("button");
    fireEvent.mouseEnter(button);

    expect(button.style.backgroundColor).toBe("rgba(0, 0, 0, 0.2)");
  });

  it("should restore background color on mouse leave", () => {
    render(
      <ActionButton onClick={mockOnClick} title="Test" emoji="🔧" />
    );

    const button = screen.getByRole("button");
    fireEvent.mouseEnter(button);
    fireEvent.mouseLeave(button);

    expect(button.style.backgroundColor).toBe("rgba(0, 0, 0, 0.1)");
  });

  it("should change to danger color on mouse enter when isDanger=true", () => {
    render(
      <ActionButton onClick={mockOnClick} title="Delete" emoji="🗑️" isDanger={true} />
    );

    const button = screen.getByRole("button");
    fireEvent.mouseEnter(button);

    expect(button.style.backgroundColor).toBe("rgba(255, 0, 0, 0.2)");
  });

  it("should not change background on mouse enter when disabled", () => {
    render(
      <ActionButton onClick={mockOnClick} title="Test" emoji="🔧" disabled={true} />
    );

    const button = screen.getByRole("button");
    const originalBg = button.style.backgroundColor;
    fireEvent.mouseEnter(button);

    expect(button.style.backgroundColor).toBe(originalBg);
  });
});
