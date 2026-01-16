import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { UsersPanel } from "~/components/projectSelection/UsersPanel";
import type { User } from "~/components/staff/UserListItem";

// Mock UserListItem component
vi.mock("~/components/staff/UserListItem", () => ({
  UserListItem: ({ user, isSelected, isEditing, onSelect, onStartEdit, onCancelEdit, onSave, onDelete }: any) => (
    <div data-testid={`user-item-${user.id}`}>
      <span>{user.firstName} {user.lastName}</span>
      {isSelected && <span data-testid="selected-badge">Selected</span>}
      {isEditing && <span data-testid="editing-badge">Editing</span>}
      <button onClick={onSelect} data-testid={`select-user-${user.id}`}>
        Select
      </button>
      <button onClick={onStartEdit} data-testid={`edit-user-${user.id}`}>
        Edit
      </button>
      <button onClick={onCancelEdit} data-testid={`cancel-edit-${user.id}`}>
        Cancel
      </button>
      <button onClick={() => onSave({ firstName: "Updated" })} data-testid={`save-user-${user.id}`}>
        Save
      </button>
      <button onClick={onDelete} data-testid={`delete-user-${user.id}`}>
        Delete
      </button>
    </div>
  ),
}));

// Mock lucide-react
vi.mock("lucide-react", () => ({
  UserPlus: () => <span data-testid="user-plus-icon">+</span>,
}));

describe("UsersPanel", () => {
  const mockUsers: User[] = [
    {
      id: 1,
      firstName: "Jean",
      lastName: "Dupont",
      email: "jean.dupont@example.com",
      password: "hashedPassword1",
      role: "user" as const,
      createdAt: new Date("2024-01-01"),
    },
    {
      id: 2,
      firstName: "Marie",
      lastName: "Martin",
      email: "marie.martin@example.com",
      password: "hashedPassword2",
      role: "admin" as const,
      createdAt: new Date("2024-01-02"),
    },
  ];

  let defaultProps: any;

  beforeEach(() => {
    vi.clearAllMocks();

    defaultProps = {
      users: mockUsers,
      selectedUserId: null,
      editingUserId: null,
      hoveredPanel: "users" as const,
      onHoverEnter: vi.fn(),
      onSelectUser: vi.fn(),
      onStartEdit: vi.fn(),
      onCancelEdit: vi.fn(),
      onSaveUser: vi.fn(),
      onDeleteUser: vi.fn(),
      onAddUser: vi.fn(),
    };
  });

  describe("Rendering", () => {
    it("renders the component with header", () => {
      render(<UsersPanel {...defaultProps} />);

      expect(screen.getByText("Employés")).toBeInTheDocument();
    });

    it("renders all users in the list", () => {
      render(<UsersPanel {...defaultProps} />);

      expect(screen.getByText(/Jean Dupont/)).toBeInTheDocument();
      expect(screen.getByText(/Marie Martin/)).toBeInTheDocument();
    });

    it("displays add user button", () => {
      render(<UsersPanel {...defaultProps} />);

      const addButton = screen.getByTitle("Ajouter un employé");
      expect(addButton).toBeInTheDocument();
      expect(screen.getByTestId("user-plus-icon")).toBeInTheDocument();
    });

    it("shows empty state when no users", () => {
      render(<UsersPanel {...defaultProps} users={[]} />);

      expect(
        screen.getByText("Aucun employé dans la base de données")
      ).toBeInTheDocument();
    });

    it("does not show empty state when users exist", () => {
      render(<UsersPanel {...defaultProps} />);

      expect(
        screen.queryByText("Aucun employé dans la base de données")
      ).not.toBeInTheDocument();
    });
  });

  describe("User Selection", () => {
    it("renders UserListItem as selected when selectedUserId matches", () => {
      render(<UsersPanel {...defaultProps} selectedUserId={1} />);

      expect(screen.getByTestId("selected-badge")).toBeInTheDocument();
    });

    it("calls onSelectUser when user is selected", () => {
      render(<UsersPanel {...defaultProps} />);

      const selectButton = screen.getByTestId("select-user-1");
      fireEvent.click(selectButton);

      expect(defaultProps.onSelectUser).toHaveBeenCalledWith(1);
    });

    it("calls onSelectUser with null to deselect when clicking selected user", () => {
      render(<UsersPanel {...defaultProps} selectedUserId={1} />);

      const selectButton = screen.getByTestId("select-user-1");
      fireEvent.click(selectButton);

      expect(defaultProps.onSelectUser).toHaveBeenCalledWith(null);
    });
  });

  describe("User Editing", () => {
    it("renders UserListItem as editing when editingUserId matches", () => {
      render(<UsersPanel {...defaultProps} editingUserId={2} />);

      expect(screen.getByTestId("editing-badge")).toBeInTheDocument();
    });

    it("calls onStartEdit and onSelectUser when edit button is clicked", () => {
      render(<UsersPanel {...defaultProps} />);

      const editButton = screen.getByTestId("edit-user-1");
      fireEvent.click(editButton);

      expect(defaultProps.onStartEdit).toHaveBeenCalledWith(1);
      expect(defaultProps.onSelectUser).toHaveBeenCalledWith(1);
    });

    it("calls onCancelEdit when cancel button is clicked", () => {
      render(<UsersPanel {...defaultProps} editingUserId={1} />);

      const cancelButton = screen.getByTestId("cancel-edit-1");
      fireEvent.click(cancelButton);

      expect(defaultProps.onCancelEdit).toHaveBeenCalled();
    });

    it("calls onSaveUser with userId and updates when save is clicked", () => {
      render(<UsersPanel {...defaultProps} editingUserId={1} />);

      const saveButton = screen.getByTestId("save-user-1");
      fireEvent.click(saveButton);

      expect(defaultProps.onSaveUser).toHaveBeenCalledWith(1, {
        firstName: "Updated",
      });
    });
  });

  describe("User Deletion", () => {
    it("calls onDeleteUser with userId when delete button is clicked", () => {
      render(<UsersPanel {...defaultProps} />);

      const deleteButton = screen.getByTestId("delete-user-2");
      fireEvent.click(deleteButton);

      expect(defaultProps.onDeleteUser).toHaveBeenCalledWith(2);
    });
  });

  describe("User Addition", () => {
    it("calls onAddUser when add button is clicked", () => {
      render(<UsersPanel {...defaultProps} />);

      const addButton = screen.getByTitle("Ajouter un employé");
      fireEvent.click(addButton);

      expect(defaultProps.onAddUser).toHaveBeenCalled();
    });
  });

  describe("Panel Hover State", () => {
    it("calls onHoverEnter when panel is hovered", () => {
      const { container } = render(<UsersPanel {...defaultProps} />);

      const panel = container.firstChild as HTMLElement;
      fireEvent.mouseEnter(panel);

      expect(defaultProps.onHoverEnter).toHaveBeenCalled();
    });

    it("applies full opacity when hoveredPanel is 'users'", () => {
      const { container } = render(
        <UsersPanel {...defaultProps} hoveredPanel="users" />
      );

      const panel = container.firstChild as HTMLElement;
      expect(panel).toHaveStyle({ opacity: 1 });
    });

    it("applies reduced opacity when hoveredPanel is 'events'", () => {
      const { container } = render(
        <UsersPanel {...defaultProps} hoveredPanel="events" />
      );

      const panel = container.firstChild as HTMLElement;
      expect(panel).toHaveStyle({ opacity: 0.5 });
    });
  });

  describe("Styling and Layout", () => {
    it("renders with purple header background", () => {
      render(<UsersPanel {...defaultProps} />);

      const header = screen.getByText("Employés").parentElement;
      expect(header).toHaveStyle({ backgroundColor: "#C997EA" });
    });

    it("renders add button with yellow background", () => {
      render(<UsersPanel {...defaultProps} />);

      const addButton = screen.getByTitle("Ajouter un employé");
      expect(addButton).toHaveStyle({ backgroundColor: "#D8B51E" });
    });

    it("renders panel with correct dimensions", () => {
      const { container } = render(<UsersPanel {...defaultProps} />);

      const panel = container.firstChild as HTMLElement;
      expect(panel).toHaveStyle({ width: "400px", flex: "0 0 400px" });
    });
  });

  describe("Multiple Users", () => {
    it("renders all users with unique keys", () => {
      render(<UsersPanel {...defaultProps} />);

      expect(screen.getByTestId("user-item-1")).toBeInTheDocument();
      expect(screen.getByTestId("user-item-2")).toBeInTheDocument();
    });

    it("maintains separate state for each user", () => {
      render(<UsersPanel {...defaultProps} selectedUserId={1} editingUserId={2} />);

      const user1 = screen.getByTestId("user-item-1");
      const user2 = screen.getByTestId("user-item-2");

      expect(user1).toContainHTML("Selected");
      expect(user2).toContainHTML("Editing");
    });
  });
});
