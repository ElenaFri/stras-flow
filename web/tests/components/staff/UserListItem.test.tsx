import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { UserListItem } from "~/components/staff/UserListItem";
import { mockToast } from "../../testHelpers/toastHelpers";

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

  it("should display user email when provided", () => {
    render(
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

    expect(screen.getByText("jean.dupont@example.com")).toBeInTheDocument();
  });

  it("should display user phone when provided", () => {
    render(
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

    expect(screen.getByText("0612345678")).toBeInTheDocument();
  });

  it("should display user address when provided", () => {
    render(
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

    expect(screen.getByText("123 Rue Test")).toBeInTheDocument();
  });

  it("should handle user without optional fields", () => {
    const minimalUser = {
      id: 2,
      firstName: "Marie",
      lastName: "Martin",
    };

    render(
      <UserListItem
        user={minimalUser}
        isSelected={true}
        isEditing={false}
        onSelect={vi.fn()}
        onStartEdit={vi.fn()}
        onCancelEdit={vi.fn()}
        onSave={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByText(/MARTIN/)).toBeInTheDocument();
    expect(screen.getByText(/Marie/)).toBeInTheDocument();
  });

  it("should show edit button when selected but not editing", () => {
    render(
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

    expect(screen.getByTitle(/Modifier/)).toBeInTheDocument();
  });

  it("should display user teams when provided", () => {
    const userWithTeams = {
      ...mockUser,
      teams: [
        {
          id: 1,
          number: 1,
          name: "Team Alpha",
          event: {
            id: 1,
            title: "Event 2025",
            startDate: "2025-01-15",
          },
        },
      ],
    };

    render(
      <UserListItem
        user={userWithTeams}
        isSelected={true}
        isEditing={false}
        onSelect={vi.fn()}
        onStartEdit={vi.fn()}
        onCancelEdit={vi.fn()}
        onSave={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByText(/Team Alpha/)).toBeInTheDocument();
  });

  it("should handle delete confirmation cancel", async () => {
    const onDelete = vi.fn();
    vi.spyOn(window, "confirm").mockReturnValue(false);

    render(
      <UserListItem
        user={mockUser}
        isSelected={true}
        isEditing={true}
        onSelect={vi.fn()}
        onStartEdit={vi.fn()}
        onCancelEdit={vi.fn()}
        onSave={vi.fn()}
        onDelete={onDelete}
      />
    );

    const deleteButton = screen.getByTitle(/Retirer de la liste/);
    fireEvent.click(deleteButton);

    expect(onDelete).not.toHaveBeenCalled();
  });

  it("should handle delete confirmation accept", async () => {
    const { confirmSpy, cleanup } = mockToast();
    const onDelete = vi.fn();

    render(
      <UserListItem
        user={mockUser}
        isSelected={true}
        isEditing={true}
        onSelect={vi.fn()}
        onStartEdit={vi.fn()}
        onCancelEdit={vi.fn()}
        onSave={vi.fn()}
        onDelete={onDelete}
      />
    );

    const deleteButton = screen.getByTitle(/Retirer de la liste/);
    fireEvent.click(deleteButton);

    // L'auto-confirm du mockToast devrait appeler onDelete
    await vi.waitFor(() => {
      expect(onDelete).toHaveBeenCalled();
    });
    
    cleanup();
  });

  it("should display complete user info when not editing", () => {
    render(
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

    expect(screen.getByText(/jean.dupont@example.com/)).toBeInTheDocument();
    expect(screen.getByText(/0612345678/)).toBeInTheDocument();
    expect(screen.getByText(/123 Rue Test/)).toBeInTheDocument();
  });

  it("should not call onSelect when in edit mode", () => {
    const onSelect = vi.fn();

    render(
      <UserListItem
        user={mockUser}
        isSelected={true}
        isEditing={true}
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

    expect(onSelect).not.toHaveBeenCalled();
  });

  it("should display user without optional fields", () => {
    const minimalUser = {
      id: 2,
      firstName: "Marie",
      lastName: "Martin",
      email: "",
      phone: "",
      address: "",
    };

    render(
      <UserListItem
        user={minimalUser}
        isSelected={false}
        isEditing={false}
        onSelect={vi.fn()}
        onStartEdit={vi.fn()}
        onCancelEdit={vi.fn()}
        onSave={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByText(/MARTIN/)).toBeInTheDocument();
    expect(screen.getByText(/Marie/)).toBeInTheDocument();
  });

  it("should handle mouse enter on non-selected item", () => {
    const { container } = render(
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

    const item = container.firstChild as HTMLElement;
    fireEvent.mouseEnter(item);
    expect(item.style.backgroundColor).toBe("rgb(245, 245, 245)");
  });

  it("should handle mouse leave on non-selected item", () => {
    const { container } = render(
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

    const item = container.firstChild as HTMLElement;
    fireEvent.mouseEnter(item);
    fireEvent.mouseLeave(item);
    expect(item.style.backgroundColor).toBe("transparent");
  });

  it("should not change background on mouse enter when selected", () => {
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

    const item = container.firstChild as HTMLElement;
    const originalBg = item.style.backgroundColor;
    fireEvent.mouseEnter(item);
    expect(item.style.backgroundColor).toBe(originalBg);
  });

  it("should display event titles when user has teams", () => {
    const userWithTeams = {
      ...mockUser,
      teams: [
        {
          id: 1,
          number: 1,
          name: "Team A",
          event: {
            id: 1,
            title: "Event 1",
            startDate: "2026-01-01",
          },
        },
        {
          id: 2,
          number: 2,
          name: "Team B",
          event: {
            id: 2,
            title: "Event 2",
            startDate: "2026-02-01",
          },
        },
      ],
    };

    render(
      <UserListItem
        user={userWithTeams}
        isSelected={false}
        isEditing={false}
        onSelect={vi.fn()}
        onStartEdit={vi.fn()}
        onCancelEdit={vi.fn()}
        onSave={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByText(/Event 1, Event 2/)).toBeInTheDocument();
  });

  it("should display 'Non assigné' when user has no teams", () => {
    const userNoTeams = {
      ...mockUser,
      teams: [],
    };

    render(
      <UserListItem
        user={userNoTeams}
        isSelected={false}
        isEditing={false}
        onSelect={vi.fn()}
        onStartEdit={vi.fn()}
        onCancelEdit={vi.fn()}
        onSave={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByText(/Non assigné/)).toBeInTheDocument();
  });
});
