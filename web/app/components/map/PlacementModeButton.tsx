import { Link, useSearchParams, useLocation } from "react-router";

export function PlacementModeButton() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const isPlacementMode = searchParams.get("mode") === "placement";
  // Supporter eventId via query (?eventId=2), via chemin (/map/events/2), ou via sessionStorage
  const queryEventId = searchParams.get("eventId");
  const pathMatch = location.pathname.match(/\/events\/(\d+)/);
  const pathEventId = pathMatch ? pathMatch[1] : null;
  const storedEventId = typeof window !== "undefined" ? sessionStorage.getItem("selectedEventId") : null;
  const eventId = queryEventId || pathEventId || storedEventId;

  // Ne pas afficher le bouton si aucun événement n'est sélectionné
  if (!eventId) {
    return null;
  }

  // Construire la nouvelle URL
  const newParams = new URLSearchParams(searchParams);
  if (isPlacementMode) {
    newParams.delete("mode");
  } else {
    newParams.set("mode", "placement");
  }
  const newSearch = newParams.toString() ? `?${newParams}` : "";

  return (
    <div
      style={{
        position: "absolute",
        bottom: "80px",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 2000,
        pointerEvents: "auto",
      }}
    >
      <Link
        // Préserver le chemin courant (ex: /map/events/2) en ne modifiant que les query params
        to={`${location.pathname}${newSearch}`}
        style={{
          padding: "10px",
          background: "#D8B51E",
          color: "#2E2E2E",
          border: "none",
          borderRadius: "50%",
          cursor: "pointer",
          fontSize: "36px",
          fontWeight: "normal",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "60px",
          height: "60px",
          boxShadow: "0 2px 6px rgba(0,0,0,0.3)",
          transition: "all 0.3s ease",
          transform: isPlacementMode ? "rotate(45deg)" : "rotate(0deg)",
          textDecoration: "none",
        }}
        title={
          isPlacementMode
            ? "Désactiver le mode placement"
            : "Activer le mode placement"
        }
      >
        ➕
      </Link>
    </div>
  );
}
