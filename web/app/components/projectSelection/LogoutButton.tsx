import { LogOut } from "lucide-react";

export interface LogoutButtonProps {
  onLogout: () => void;
}

/**
 * Bouton de déconnexion fixe en haut à droite
 */
export function LogoutButton({ onLogout }: LogoutButtonProps) {
  return (
    <button
      onClick={onLogout}
      style={{
        position: "fixed",
        top: "20px",
        right: "20px",
        padding: "8px 12px",
        background: "#D8B51E",
        border: "none",
        borderRadius: "6px",
        cursor: "pointer",
        fontSize: "12px",
        color: "#000",
        fontWeight: "600",
        display: "flex",
        alignItems: "center",
        gap: "6px",
        boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
        zIndex: 1000,
      }}
      title="Déconnexion"
    >
      <LogOut size={16} />
      Déconnexion
    </button>
  );
}
