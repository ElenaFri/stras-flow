import { Form, useNavigate } from "react-router";
import { useState } from "react";
import { DateCalendar } from "~/components/map/DateCalendar";
import { DraggableModal } from "~/components/common/DraggableModal";
import { toast } from "~/utils/toast";

interface SecurityZone {
  name: string;
  type?: string;
  geometry: {
    type: "Polygon" | "LineString";
    coordinates: number[][][] | number[][];
  };
  color?: string;
  startTime?: string;
  speedMin?: number;
  speedMax?: number;
}

interface EventEditFormProps {
  event: any;
  eventId: string;
  existingZones: SecurityZone[];
  searchParams: URLSearchParams;
  onClose: () => void;
  onZonesUpdate: (params: URLSearchParams) => void;
}

export function EventEditForm({
  event,
  eventId,
  existingZones,
  searchParams,
  onClose,
  onZonesUpdate,
}: EventEditFormProps) {
  const navigate = useNavigate();
  const [startDate, setStartDate] = useState(
    event?.startDate ? String(event.startDate).slice(0, 10) : "",
  );
  const [endDate, setEndDate] = useState(
    event?.endDate ? String(event.endDate).slice(0, 10) : "",
  );

  // Gestion des géométries
  // newZones = nouvelles géométries à enregistrer (envoyées à l'API)
  // securityZones = toutes les géométries (existantes + nouvelles) pour affichage
  const newZonesStr = searchParams.get("securityZones");
  const newZones = newZonesStr ? JSON.parse(newZonesStr) : [];
  const securityZones = [...existingZones, ...newZones];
  const isDrawing = searchParams.get("drawing") === "true";
  const currentZoneName = searchParams.get("currentZoneName") || "";

  const [showAddZone, setShowAddZone] = useState(false);
  const [zoneName, setZoneName] = useState("");
  const [zoneColor, setZoneColor] = useState("#8A33A6");
  const [zoneType, setZoneType] = useState("ZONE");
  const [startTime, setStartTime] = useState("");
  const [speedMin, setSpeedMin] = useState("");
  const [speedMax, setSpeedMax] = useState("");

  const handleStartDrawing = () => {
    if (!zoneName.trim()) {
      toast.warning("Veuillez donner un nom à la géométrie");
      return;
    }

    if (zoneType === "PARCOURS") {
      if (!startTime) {
        toast.warning("Veuillez indiquer la date et heure de début du parcours");
        return;
      }
      if (!speedMax || parseFloat(speedMax) <= 0) {
        toast.warning("Veuillez indiquer la vitesse du participant le plus rapide");
        return;
      }
      if (!speedMin || parseFloat(speedMin) <= 0) {
        toast.warning("Veuillez indiquer la vitesse du participant le plus lent");
        return;
      }
      if (parseFloat(speedMin) > parseFloat(speedMax)) {
        toast.warning("La vitesse du plus lent ne peut pas être supérieure à celle du plus rapide");
        return;
      }
    }

    const params = new URLSearchParams(searchParams);
    params.set("currentZoneName", zoneName);
    params.set("currentZoneColor", zoneColor);
    params.set("currentZoneType", zoneType);

    if (zoneType === "PARCOURS") {
      params.set("currentStartTime", startTime);
      params.set("currentSpeedMin", speedMin);
      params.set("currentSpeedMax", speedMax);
    }

    params.set("drawing", "true");
    onZonesUpdate(params);
    
    // Fermer le formulaire d'ajout pour éviter que la carte soit non cliquable
    setShowAddZone(false);
    
    // Réinitialiser les champs pour permettre d'ajouter une autre géométrie après
    setZoneName("");
    setZoneColor("#8A33A6");
    setZoneType("ZONE");
    setStartTime("");
    setSpeedMin("");
    setSpeedMax("");
  };

  const handleDeleteZone = (index: number) => {
    // Si l'index est dans les zones existantes, on ne peut pas les supprimer ici
    // (il faudrait une API de suppression séparée)
    if (index < existingZones.length) {
      toast.warning("Impossible de supprimer les géométries existantes depuis cette interface");
      return;
    }
    
    // Supprimer uniquement des nouvelles zones
    const newZoneIndex = index - existingZones.length;
    const updatedNewZones = newZones.filter((_: any, i: number) => i !== newZoneIndex);
    const params = new URLSearchParams(searchParams);
    params.set("securityZones", JSON.stringify(updatedNewZones));
    onZonesUpdate(params);
  };

  // Si on est en mode dessin, ne pas afficher le modal
  if (isDrawing) {
    return null;
  }

  return (
    <DraggableModal
      isOpen={true}
      onClose={onClose}
      title="Modifier l'événement"
      width="600px"
      maxHeight="90vh"
    >
      <Form method="post">
        <input type="hidden" name="intent" value="update-event" />
        <input type="hidden" name="newSecurityZones" value={JSON.stringify(newZones)} />

        {/* Informations de base */}
        <div style={{ marginBottom: "24px" }}>
          <label
            style={{
              fontWeight: 600,
              color: "#000",
              display: "block",
              marginBottom: "6px",
            }}
          >
            Nom de l'événement *
          </label>
          <input
            name="name"
            defaultValue={event?.title || ""}
            required
            style={{
              width: "100%",
              marginBottom: 16,
              padding: "12px",
              borderRadius: 10,
              border: "1px solid #ccc",
              fontSize: "15px",
              color: "#000",
            }}
          />

          <label
            style={{
              fontWeight: 600,
              color: "#000",
              display: "block",
              marginBottom: "6px",
            }}
          >
            Date de début *
          </label>
          <input type="hidden" name="startDate" value={startDate} />
          <div onClick={(e) => e.stopPropagation()} style={{ marginBottom: 16 }}>
            <DateCalendar selectedDate={startDate} onSelect={(d) => setStartDate(d)} />
          </div>

          <label
            style={{
              fontWeight: 600,
              color: "#000",
              display: "block",
              marginBottom: "6px",
            }}
          >
            Date de fin *
          </label>
          <input type="hidden" name="endDate" value={endDate} />
          <div onClick={(e) => e.stopPropagation()} style={{ marginBottom: 16 }}>
            <DateCalendar selectedDate={endDate} onSelect={(d) => setEndDate(d)} />
          </div>

          <label
            style={{
              fontWeight: 600,
              color: "#000",
              display: "block",
              marginBottom: "6px",
            }}
          >
            Description
          </label>
          <textarea
            name="description"
            defaultValue={event.description || ""}
            rows={3}
            style={{
              width: "100%",
              marginBottom: 20,
              padding: "12px",
              borderRadius: 10,
              border: "1px solid #ccc",
              fontSize: "15px",
              color: "#2E2E2E",
            }}
          />
        </div>

        {/* Géométries */}
        <div style={{ marginBottom: "24px" }}>
          <h3 style={{ margin: "0 0 12px 0", fontSize: "16px", color: "#2E2E2E" }}>
            Géométries (zones et parcours)
          </h3>

          {securityZones.length > 0 && (
            <div style={{ marginBottom: "16px" }}>
              {securityZones.map((zone: SecurityZone, index: number) => (
                <div
                  key={index}
                  style={{
                    padding: "12px",
                    background: "#f0f9f0",
                    borderRadius: "8px",
                    marginBottom: "8px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderLeft: `4px solid ${zone.color || "#8A33A6"}`,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <div
                      style={{
                        width: "24px",
                        height: "24px",
                        backgroundColor: zone.color || "#8A33A6",
                        borderRadius: "4px",
                        border: "1px solid #ccc",
                      }}
                    />
                    <div>
                      <p style={{ margin: 0, color: "#8A33A6", fontWeight: "bold" }}>
                        ✓ {zone.name}
                      </p>
                      <p style={{ margin: 0, fontSize: "12px", color: "#666" }}>
                        {zone.type || "ZONE"} - {zone.geometry.coordinates[0].length - 1} points
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteZone(index)}
                    style={{
                      padding: "6px 12px",
                      background: "#ff4444",
                      color: "white",
                      border: "none",
                      borderRadius: "4px",
                      cursor: "pointer",
                      fontSize: "12px",
                    }}
                  >
                    Supprimer
                  </button>
                </div>
              ))}
            </div>
          )}

          {!showAddZone ? (
            <button
              type="button"
              onClick={() => setShowAddZone(true)}
              style={{
                padding: "10px 20px",
                background: "#8A33A6",
                color: "white",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontWeight: "bold",
                width: "100%",
              }}
            >
              + Ajouter une géométrie
            </button>
          ) : (
            <div style={{ background: "#f5f5f5", padding: "16px", borderRadius: "8px" }}>
              <label style={{ display: "block", marginBottom: "8px", fontWeight: "bold", color: "#2E2E2E" }}>
                Nom *
              </label>
              <input
                type="text"
                value={zoneName}
                onChange={(e) => setZoneName(e.target.value)}
                placeholder="Ex: Zone de départ, Parcours 5km..."
                style={{
                  width: "100%",
                  padding: "10px",
                  border: "1px solid #ccc",
                  borderRadius: "6px",
                  fontSize: "14px",
                  color: "#2E2E2E",
                  marginBottom: "12px",
                }}
              />

              <label style={{ display: "block", marginBottom: "8px", fontWeight: "bold", color: "#2E2E2E" }}>
                Type *
              </label>
              <select
                value={zoneType}
                onChange={(e) => setZoneType(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px",
                  border: "1px solid #ccc",
                  borderRadius: "6px",
                  fontSize: "14px",
                  color: "#2E2E2E",
                  backgroundColor: "white",
                  marginBottom: "12px",
                }}
              >
                <option value="ZONE">Zone de sécurité</option>
                <option value="PARCOURS">Parcours</option>
              </select>

              {zoneType === "PARCOURS" && (
                <>
                  <label style={{ display: "block", marginBottom: "8px", fontWeight: "bold", color: "#2E2E2E" }}>
                    Date et heure de début *
                  </label>
                  <input
                    type="datetime-local"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px",
                      border: "1px solid #ccc",
                      borderRadius: "6px",
                      fontSize: "14px",
                      color: "#2E2E2E",
                      marginBottom: "12px",
                    }}
                  />

                  <label style={{ display: "block", marginBottom: "8px", fontWeight: "bold", color: "#2E2E2E" }}>
                    Vitesse du plus rapide (km/h) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={speedMax}
                    onChange={(e) => setSpeedMax(e.target.value)}
                    placeholder="Ex: 15"
                    style={{
                      width: "100%",
                      padding: "10px",
                      border: "1px solid #ccc",
                      borderRadius: "6px",
                      fontSize: "14px",
                      color: "#2E2E2E",
                      marginBottom: "12px",
                    }}
                  />

                  <label style={{ display: "block", marginBottom: "8px", fontWeight: "bold", color: "#2E2E2E" }}>
                    Vitesse du plus lent (km/h) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={speedMin}
                    onChange={(e) => setSpeedMin(e.target.value)}
                    placeholder="Ex: 8"
                    style={{
                      width: "100%",
                      padding: "10px",
                      border: "1px solid #ccc",
                      borderRadius: "6px",
                      fontSize: "14px",
                      color: "#2E2E2E",
                      marginBottom: "12px",
                    }}
                  />
                </>
              )}

              <label style={{ display: "block", marginBottom: "8px", fontWeight: "bold", color: "#2E2E2E" }}>
                Couleur *
              </label>
              <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "12px" }}>
                <input
                  type="color"
                  value={zoneColor}
                  onChange={(e) => setZoneColor(e.target.value)}
                  style={{
                    width: "60px",
                    height: "40px",
                    border: "1px solid #ccc",
                    borderRadius: "6px",
                    cursor: "pointer",
                  }}
                />
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {["#8A33A6", "#FF6B6B", "#4ECDC4", "#FFE66D", "#95E1D3", "#F38181"].map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setZoneColor(color)}
                      style={{
                        width: "32px",
                        height: "32px",
                        backgroundColor: color,
                        border: zoneColor === color ? "3px solid #2E2E2E" : "1px solid #ccc",
                        borderRadius: "4px",
                        cursor: "pointer",
                      }}
                      title={color}
                    />
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddZone(false);
                    setZoneName("");
                    setZoneColor("#8A33A6");
                    setZoneType("ZONE");
                    setStartTime("");
                    setSpeedMin("");
                    setSpeedMax("");
                  }}
                  style={{
                    flex: 1,
                    padding: "8px 16px",
                    background: "#e0e0e0",
                    color: "#2E2E2E",
                    border: "none",
                    borderRadius: "6px",
                    cursor: "pointer",
                  }}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleStartDrawing}
                  style={{
                    flex: 1,
                    padding: "8px 16px",
                    background: "#8A33A6",
                    color: "white",
                    border: "none",
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontWeight: "bold",
                  }}
                >
                  Dessiner sur la carte
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Boutons d'action */}
        <div style={{ display: "flex", gap: "12px", marginTop: "20px" }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              flex: 1,
              padding: "14px",
              background: "white",
              color: "#000",
              border: "1px solid #ccc",
              borderRadius: 10,
              fontSize: "16px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Annuler
          </button>
          <button
            type="submit"
            onClick={(e) => {
              // Validation des dates
              if (startDate && endDate && endDate < startDate) {
                e.preventDefault();
                toast.error("La date de fin ne peut pas être antérieure à la date de début");
                return;
              }
            }}
            style={{
              flex: 1,
              padding: "14px",
              background: "#8A33A6",
              color: "white",
              border: "none",
              borderRadius: 10,
              fontSize: "16px",
              fontWeight: 700,
              cursor: "pointer",
              boxShadow: "0 5px 14px rgba(138,51,166,0.4)",
            }}
          >
            Enregistrer les modifications
          </button>
        </div>
      </Form>
    </DraggableModal>
  );
}
