// Bouton pour visualiser un point sur la carte

interface ViewOnMapButtonProps {
  lat: number;
  lon: number;
  zoom?: number;
}

export function ViewOnMapButton({ lat, lon, zoom = 19 }: ViewOnMapButtonProps) {
  return (
    <a
      href={`/map?lat=${lat}&lon=${lon}&zoom=${zoom}`}
      style={{
        display: "inline-block",
        marginTop: "0.75rem",
        padding: "0.5rem 1rem",
        backgroundColor: "#8A33A6",
        color: "white",
        borderRadius: "4px",
        fontSize: "0.85rem",
        fontWeight: 500,
        textDecoration: "none",
        textAlign: "center",
        transition: "background-color 0.2s",
      }}
      onClick={(e) => e.stopPropagation()}
      onMouseEnter={(e) => {
        e.currentTarget.style.backgroundColor = "#6B1E7A";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = "#8A33A6";
      }}
    >
      🗺️ Voir sur la carte
    </a>
  );
}
