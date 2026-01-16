import React from "react";

interface EditableFieldProps {
  label: string;
  emoji: string;
  value: string;
  isEditing: boolean;
  isEditingThisField: boolean;
  fieldName: string;
  type?: "text" | "email";
  onStartEdit: (field: string, value: string) => void;
  onSave: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  editValue: string;
  onEditValueChange: (value: string) => void;
}

export function EditableField({
  label,
  emoji,
  value,
  isEditing,
  isEditingThisField,
  fieldName,
  type = "text",
  onStartEdit,
  onSave,
  onKeyDown,
  editValue,
  onEditValueChange,
}: EditableFieldProps) {
  if (isEditingThisField) {
    return (
      <input
        type={type}
        value={editValue}
        onChange={(e) => onEditValueChange(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={onSave}
        autoFocus
        style={{
          padding: "0.5rem",
          border: "2px solid #C997EA",
          borderRadius: "4px",
          fontSize: "0.95rem",
          color: "#000",
        }}
      />
    );
  }

  return (
    <div
      onClick={() => onStartEdit(fieldName, value || "")}
      style={{
        color: value ? "#000" : "#999",
        cursor: isEditing ? "text" : "default",
        padding: "0.15rem",
        borderRadius: "4px",
        transition: "background-color 0.2s",
      }}
      onMouseEnter={(e) =>
        isEditing &&
        (e.currentTarget.style.backgroundColor = "rgba(201, 151, 234, 0.1)")
      }
      onMouseLeave={(e) =>
        (e.currentTarget.style.backgroundColor = "transparent")
      }
    >
      <strong>
        {emoji} {label} :
      </strong>{" "}
      {value || "Cliquer pour ajouter"}
    </div>
  );
}
