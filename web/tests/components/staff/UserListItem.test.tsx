import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { UserListItem } from "~/components/staff/UserListItem";

describe("UserListItem", () => {
  const mockUser = {
    id: 1,
    firstName: "Jean",
    lastName: "Dupont",
    email: "jean.dupont@example.com",
    phone: "0612345678",
    address: "123 Rue Test",
  };

  it("should render user information", () => {
    render(
      <UserListItem
        user={mockUser}
        isSelected={false}
        isEditing={false}
        onSelect={vi.fn()}
        onStartEdit={vi.fn()}
        onCancelEdit={vi.fn()}
        onSave={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByText(/DUPONT/)).toBeInTheDocument();
    expect(screen.getByText(/Jean/)).toBeInTheDocument();
  });

  it("should call onSelect when clicked", () => {
    const onSelect = vi.fn();

    render(
      <UserListItem
        user={mockUser}
        isSelected={false}
        isEditing={false}
        onSelect={onSelect}
        onStartEdit={vi.fn()}
        onCancelEdit={vi.fn()}
        onSave={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const userCard = screen.getByText(/DUPONT/).closest("div");
    if (userCard) {
      fireEvent.click(userCard);
    }

    expect(onSelect).toHaveBeenCalled();
  });

  it("should show edit mode when isEditing", () => {
    render(
      <UserListItem
        user={mockUser}
        isSelected={true}
        isEditing={true}
        onSelect={vi.fn()}
        onStartEdit={vi.fn()}
        onCancelEdit={vi.fn()}
        onSave={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    // En mode édition, on a les boutons de sauvegarde et annulation
    expect(screen.getByTitle(/Terminer la modification/)).toBeInTheDocument();
    expect(screen.getByTitle(/Retirer de la liste/)).toBeInTheDocument();
  });

  it("should apply selection style when isSelected", () => {
    const { container } = render(
      <UserListItem
        user={mockUser}
        isSelected={true}
        isEditing={false}
        onSelect={vi.fn()}
        onStartEdit={vi.fn()}
        onCancelEdit={vi.fn()}
        onSave={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    // Vérifier qu'un style de sélection est appliqué (background gris clair)
    expect(container.innerHTML).toContain("rgb(249, 249, 249)");
  });
});
