import { Link, useSearchParams } from "react-router";

export function AttentionPointButton() {
  const [searchParams] = useSearchParams();
  const isAttentionMode = searchParams.get("mode") === "attentionPoint";
  const eventId = searchParams.get("eventId");

  // Ne pas afficher le bouton si aucun événement n'est sélectionné
  if (!eventId) {
    return null;
  }

  // Construire la nouvelle URL
  const newParams = new URLSearchParams(searchParams);
  if (isAttentionMode) {
    newParams.delete("mode");
  } else {
    newParams.set("mode", "attentionPoint");
  }
  const newSearch = newParams.toString() ? `?${newParams}` : "";

  return (
    <div
      style={{
        position: "absolute",
        bottom: "80px",
        left: "calc(50% + 75px)",
        transform: "translateX(-50%)",
        zIndex: 2000,
        pointerEvents: "auto",
      }}
    >
      <Link
        to={`/map${newSearch}`}
        style={{
          padding: "10px",
          background: "#FF6B00",
          color: "white",
          border: "none",
          borderRadius: "50%",
          cursor: "pointer",
          fontSize: "28px",
          fontWeight: "bold",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "60px",
          height: "60px",
          boxShadow: "0 2px 6px rgba(0,0,0,0.3)",
          transition: "all 0.3s ease",
          transform: isAttentionMode ? "rotate(45deg)" : "rotate(0deg)",
          textDecoration: "none",
        }}
        title={
          isAttentionMode
            ? "Désactiver le mode point d'attention"
            : "Activer le mode point d'attention"
        }
      >
        !
      </Link>
    </div>
  );
}
