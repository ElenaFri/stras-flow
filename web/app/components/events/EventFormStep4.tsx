import { Form } from "react-router";
import { ZoneDrawingMap } from "~/components/map/ZoneDrawingMap";

interface EventFormStep4Props {
  name: string;
  startDate: string;
  endDate: string;
  description: string;
  geometry: string;
  searchParams?: URLSearchParams;
  onBack: () => void;
  onStartDrawing?: () => void;
  onGeometrySave?: (params: URLSearchParams) => void;
}

export function EventFormStep4({
  name,
  startDate,
  endDate,
  description,
  geometry,
  searchParams,
  onBack,
  onStartDrawing,
  onGeometrySave,
}: EventFormStep4Props) {
  const isZoneDrawingMode = onGeometrySave && searchParams;

  return (
    <div>
      <div style={{ marginBottom: "20px" }}>
        <p
          style={{
            marginBottom: "16px",
            color: "#555",
            fontWeight: isZoneDrawingMode ? "bold" : "normal",
          }}
        >
          {isZoneDrawingMode
            ? "Définissez la zone à sécuriser en cliquant sur la carte (terminez avec le premier point)."
            : "Définissez la zone de votre événement en cliquant sur la carte pour créer un polygone."}
        </p>
        {isZoneDrawingMode ? (
          <ZoneDrawingMap
            onZoneDrawn={(coords) => {
              const geoJson = {
                type: "Polygon",
                coordinates: [coords],
              };
              const params = new URLSearchParams(searchParams);
              params.set("geometry", JSON.stringify(geoJson));
              onGeometrySave(params);
            }}
            initialZone={
              geometry && geometry.trim()
                ? (() => {
                    try {
                      const parsed = JSON.parse(geometry);
                      return parsed.coordinates?.[0] || undefined;
                    } catch {
                      return undefined;
                    }
                  })()
                : undefined
            }
          />
        ) : (
          geometry && (
            <div
              style={{
                padding: "12px",
                background: "#f0f9f0",
                borderRadius: "8px",
                marginBottom: "16px",
              }}
            >
              <p style={{ margin: 0, color: "#8A33A6", fontWeight: "bold" }}>
                ✓ Zone définie
              </p>
            </div>
          )
        )}
      </div>
      <div
        style={{
          display: "flex",
          gap: "12px",
          justifyContent: "flex-end",
          marginTop: isZoneDrawingMode ? "16px" : "0",
        }}
      >
        <button
          type="button"
          onClick={onBack}
          style={{
            padding: "10px 20px",
            background: "#e0e0e0",
            color: "#2E2E2E",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
            fontWeight: "bold",
          }}
        >
          Retour
        </button>
        {!geometry && onStartDrawing && (
          <button
            type="button"
            onClick={onStartDrawing}
            style={{
              padding: "10px 20px",
              background: "#8A33A6",
              color: "#2E2E2E",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            Dessiner la zone
          </button>
        )}
        {geometry && (
          <Form
            method="POST"
            style={{
              display: "inline",
              position: "relative",
              zIndex: 2000,
            }}
          >
            <input type="hidden" name="intent" value="create-event" />
            <input type="hidden" name="name" value={name} />
            <input type="hidden" name="startDate" value={startDate} />
            <input type="hidden" name="endDate" value={endDate} />
            <input type="hidden" name="description" value={description} />
            <input type="hidden" name="geometry" value={geometry} />
            <button
              type="submit"
              style={{
                padding: "10px 20px",
                background: "#8A33A6",
                color: "white",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontWeight: "bold",
                position: "relative",
                zIndex: 2000,
              }}
            >
              Créer l'événement
            </button>
          </Form>
        )}
      </div>
    </div>
  );
}
