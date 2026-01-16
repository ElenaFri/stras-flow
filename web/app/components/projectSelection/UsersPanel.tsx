import { UserPlus } from "lucide-react";
import { UserListItem } from "~/components/staff/UserListItem";
import type { User } from "../staff/UserListItem";

export interface UsersPanelProps {
  users: User[];
  selectedUserId: number | null;
  editingUserId: number | null;
  hoveredPanel: "events" | "users";
  onHoverEnter: () => void;
  onSelectUser: (userId: number | null) => void;
  onStartEdit: (userId: number) => void;
  onCancelEdit: () => void;
  onSaveUser: (userId: number, updates: Partial<User>) => Promise<void>;
  onDeleteUser: (userId: number) => void;
  onAddUser: () => void;
}

/**
 * Panneau de gestion des utilisateurs/employés
 */
export function UsersPanel({
  users,
  selectedUserId,
  editingUserId,
  hoveredPanel,
  onHoverEnter,
  onSelectUser,
  onStartEdit,
  onCancelEdit,
  onSaveUser,
  onDeleteUser,
  onAddUser,
}: UsersPanelProps) {
  return (
    <div
      onMouseEnter={onHoverEnter}
      style={{
        background: "white",
        borderRadius: "12px",
        overflow: "hidden",
        maxHeight: "calc(100vh - 80px)",
        display: "flex",
        flexDirection: "column",
        width: "400px",
        flex: "0 0 400px",
        boxShadow: "0 8px 32px rgba(0,0,0,0.2)",
        opacity: hoveredPanel === "users" ? 1 : 0.5,
        transition: "opacity 0.3s ease",
      }}
    >
      {/* Header violet */}
      <div
        style={{
          backgroundColor: "#C997EA",
          padding: "1rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <h2
          style={{
            margin: 0,
            color: "#000",
            fontSize: "1.25rem",
            fontWeight: "600",
          }}
        >
          Employés
        </h2>
        <button
          onClick={onAddUser}
          style={{
            width: "32px",
            height: "32px",
            borderRadius: "50%",
            border: "none",
            backgroundColor: "#D8B51E",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#000",
          }}
          title="Ajouter un employé"
        >
          <UserPlus size={18} />
        </button>
      </div>

      {/* Liste scrollable */}
      <div
        style={{
          overflowY: "auto",
          flex: 1,
        }}
      >
        {users.map((user: User) => (
          <UserListItem
            key={user.id}
            user={user}
            isSelected={selectedUserId === user.id}
            isEditing={editingUserId === user.id}
            onSelect={() =>
              onSelectUser(selectedUserId === user.id ? null : user.id)
            }
            onStartEdit={() => {
              onStartEdit(user.id);
              onSelectUser(user.id);
            }}
            onCancelEdit={onCancelEdit}
            onSave={(updates) => onSaveUser(user.id, updates)}
            onDelete={() => onDeleteUser(user.id)}
          />
        ))}
        {users.length === 0 && (
          <div
            style={{
              padding: "2rem",
              textAlign: "center",
              color: "#666",
            }}
          >
            Aucun employé dans la base de données
          </div>
        )}
      </div>
    </div>
  );
}
