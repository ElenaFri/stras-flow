import { describe, it, expect, vi } from "vitest";
import { EditableField } from "~/components/staff/EditableField";
import { render, screen, fireEvent } from "@testing-library/react";

describe("EditableField", () => {
  const defaultProps = {
    label: "Email",
    value: "test@example.com",
    isEditing: false,
    isEditingThisField: false,
    fieldName: "email",
    onStartEdit: vi.fn(),
    onSave: vi.fn(),
    onKeyDown: vi.fn(),
    editValue: "",
    onEditValueChange: vi.fn(),
    emoji: "📧",
  };

  it("should render label and value when not editing", () => {
    render(<EditableField {...defaultProps} />);

    expect(screen.getByText(/Email/)).toBeInTheDocument();
    expect(screen.getByText("test@example.com")).toBeInTheDocument();
  });

  it("should render input when editing this field", () => {
    render(
      <EditableField
        {...defaultProps}
        isEditingThisField={true}
        editValue="test@example.com"
      />
    );

    const input = screen.getByDisplayValue("test@example.com");
    expect(input).toBeInTheDocument();
  });

  it("should call onEditValueChange when input value changes", () => {
    const onEditValueChange = vi.fn();

    render(
      <EditableField
        {...defaultProps}
        isEditingThisField={true}
        editValue="test@example.com"
        onEditValueChange={onEditValueChange}
      />
    );

    const input = screen.getByDisplayValue("test@example.com");
    fireEvent.change(input, { target: { value: "new@example.com" } });

    expect(onEditValueChange).toHaveBeenCalledWith("new@example.com");
  });

  it("should display placeholder when value is empty", () => {
    render(<EditableField {...defaultProps} value="" />);

    expect(screen.getByText("Cliquer pour ajouter")).toBeInTheDocument();
  });

  it("should render with emoji", () => {
    const { container } = render(<EditableField {...defaultProps} />);

    expect(container.textContent).toContain("📧");
  });

  it("should call onStartEdit when clicked in edit mode", () => {
    const onStartEdit = vi.fn();

    render(
      <EditableField
        {...defaultProps}
        isEditing={true}
        onStartEdit={onStartEdit}
      />
    );

    const field = screen.getByText(/Email/).parentElement;
    if (field) {
      fireEvent.click(field);
    }

    expect(onStartEdit).toHaveBeenCalledWith("email", "test@example.com");
  });
});
