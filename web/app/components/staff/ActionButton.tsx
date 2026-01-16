import React from "react";

interface ActionButtonProps {
  onClick: () => void;
  disabled?: boolean;
  emoji: string;
  title: string;
  isDanger?: boolean;
}

export function ActionButton({
  onClick,
  disabled = false,
  emoji,
  title,
  isDanger = false,
}: ActionButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        width: "32px",
        height: "32px",
        borderRadius: "50%",
        backgroundColor: "rgba(0, 0, 0, 0.1)",
        border: "none",
        cursor: disabled ? "not-allowed" : "pointer",
        fontSize: "1.2rem",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transition: "background-color 0.2s",
        opacity: disabled ? 0.5 : 1,
      }}
      onMouseEnter={(e) => {
        if (!disabled) {
          e.currentTarget.style.backgroundColor = isDanger
            ? "rgba(255, 0, 0, 0.2)"
            : "rgba(0, 0, 0, 0.2)";
        }
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = "rgba(0, 0, 0, 0.1)";
      }}
      title={title}
    >
      {emoji}
    </button>
  );
}
