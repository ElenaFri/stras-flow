import { Form } from "react-router";
import { toast } from "~/utils/toast";
import { ZoneDrawingMap } from "~/components/map/ZoneDrawingMap";
import { useState } from "react";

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

interface EventFormStep4Props {
  name: string;
  startDate: string;
  endDate: string;
  description: string;
  securityZones: SecurityZone[];
  currentZoneName: string;
  searchParams?: URLSearchParams;
  onBack: () => void;
  onStartDrawing?: () => void;
  onZonesUpdate?: (params: URLSearchParams) => void;
  isEditMode?: boolean;
  eventId?: string;
}

export function EventFormStep4({
  name,
  startDate,
  endDate,
  description,
  securityZones,
  currentZoneName,
  searchParams,
  onBack,
  onStartDrawing,
  onZonesUpdate,
  isEditMode = false,
  eventId,
}: EventFormStep4Props) {
  const isZoneDrawingMode = searchParams?.get("drawing") === "true";
  const storedColor = searchParams?.get("currentZoneColor") || "#8A33A6";
  const storedType = searchParams?.get("currentZoneType") || "ZONE";
  const [zoneName, setZoneName] = useState(currentZoneName || "");
  const [zoneColor, setZoneColor] = useState(storedColor);
  const [zoneType, setZoneType] = useState(storedType);
  const [startTime, setStartTime] = useState("");
  const [speedMin, setSpeedMin] = useState("");
  const [speedMax, setSpeedMax] = useState("");
  const [showNameInput, setShowNameInput] = useState(false);

  const handleAddZone = () => {
    setShowNameInput(true);
  };

  const handleStartDrawingWithName = () => {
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
    
    const params = new URLSearchParams(searchParams || "");
    params.set("currentZoneName", zoneName);
    params.set("currentZoneColor", zoneColor);
    params.set("currentZoneType", zoneType);
    
    if (zoneType === "PARCOURS") {
      params.set("currentStartTime", startTime);
      params.set("currentSpeedMin", speedMin);
      params.set("currentSpeedMax", speedMax);
    }
    
    params.set("drawing", "true");
    params.set("polygonPoints", "[]");
    onZonesUpdate?.(params);
  };

  const handleDeleteZone = (index: number) => {
    const newZones = securityZones.filter((_, i) => i !== index);
    const params = new URLSearchParams(searchParams || "");
    params.set("securityZones", JSON.stringify(newZones));
    onZonesUpdate?.(params);
  };

  return (
    <div>
      <div style={{ marginBottom: "20px" }}>
        {/* Liste des zones déjà créées */}
        {securityZones.length > 0 && (
          <div style={{ marginBottom: "16px" }}>
            {securityZones.map((zone, index) => (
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
                      {zone.geometry.coordinates[0].length - 1} points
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

        {isZoneDrawingMode ? (
          <>
            {/* Afficher un message différent selon le contexte */}
            <p
              style={{
                marginBottom: "16px",
                color: "#555",
                fontWeight: "bold",
                textAlign: "center",
              }}
            >
              {isEditMode 
                ? `🗺️ Dessinez "${currentZoneName}" directement sur la carte principale. Cliquez pour ajouter des points, terminez en cliquant sur le premier point (jaune).`
                : `Définissez la géométrie "${currentZoneName}" en cliquant sur la carte (terminez avec le premier point jaune).`}
            </p>
            
            {/* ZoneDrawingMap uniquement pour la création (pas l'édition) */}
            {!isEditMode && (
              <ZoneDrawingMap
                geometryType={
                  (searchParams?.get("currentZoneType") || "ZONE") === "PARCOURS" 
                    ? "LineString" 
                    : "Polygon"
                }
                onZoneDrawn={(coords) => {
                  const geomType = searchParams?.get("currentZoneType") || "ZONE";
                  const newZone: SecurityZone = {
                    name: currentZoneName,
                    type: geomType,
                    geometry: {
                      type: geomType === "PARCOURS" ? "LineString" : "Polygon",
                      coordinates: geomType === "PARCOURS" ? coords : [coords],
                    },
                    color: zoneColor,
                  };
                  
                  // Ajouter les champs spécifiques aux parcours
                  if (geomType === "PARCOURS") {
                    newZone.startTime = searchParams?.get("currentStartTime") || undefined;
                    newZone.speedMin = searchParams?.get("currentSpeedMin") 
                      ? parseFloat(searchParams.get("currentSpeedMin")!) 
                      : undefined;
                    newZone.speedMax = searchParams?.get("currentSpeedMax") 
                      ? parseFloat(searchParams.get("currentSpeedMax")!) 
                      : undefined;
                  }
                  
                  const updatedZones = [...securityZones, newZone];
                  const params = new URLSearchParams(searchParams);
                  params.set("securityZones", JSON.stringify(updatedZones));
                  params.set("currentZoneName", "");
                  params.delete("drawing");
                  params.delete("currentZoneType");
                  params.delete("currentStartTime");
                  params.delete("currentSpeedMin");
                  params.delete("currentSpeedMax");
                  onZonesUpdate?.(params);
                  
                  // Réinitialiser les états locaux
                  setShowNameInput(false);
                  setZoneName("");
                  setZoneColor("#8A33A6");
                  setZoneType("ZONE");
                  setStartTime("");
                  setSpeedMin("");
                  setSpeedMax("");
                }}
              />
            )}
          </>
        ) : showNameInput ? (
          <div style={{ marginBottom: "16px" }}>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                fontWeight: "bold",
                color: "#2E2E2E",
              }}
            >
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
              }}
            />
            <label
              style={{
                display: "block",
                marginTop: "12px",
                marginBottom: "8px",
                fontWeight: "bold",
                color: "#2E2E2E",
              }}
            >
              Type de géométrie *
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
              }}
            >
              <option value="ZONE">Zone de sécurité</option>
              <option value="PARCOURS">Parcours</option>
            </select>
            
            {/* Champs spécifiques aux parcours */}
            {zoneType === "PARCOURS" && (
              <>
                <label
                  style={{
                    display: "block",
                    marginTop: "12px",
                    marginBottom: "8px",
                    fontWeight: "bold",
                    color: "#2E2E2E",
                  }}
                >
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
                  }}
                />
                
                <label
                  style={{
                    display: "block",
                    marginTop: "12px",
                    marginBottom: "8px",
                    fontWeight: "bold",
                    color: "#2E2E2E",
                  }}
                >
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
                  }}
                />
                
                <label
                  style={{
                    display: "block",
                    marginTop: "12px",
                    marginBottom: "8px",
                    fontWeight: "bold",
                    color: "#2E2E2E",
                  }}
                >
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
                  }}
                />
              </>
            )}
            
            <label
              style={{
                display: "block",
                marginTop: "12px",
                marginBottom: "8px",
                fontWeight: "bold",
                color: "#2E2E2E",
              }}
            >
              Couleur *
            </label>
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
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
            <div style={{ marginTop: "12px", display: "flex", gap: "8px" }}>
              <button
                type="button"
                onClick={() => {
                  setShowNameInput(false);
                  setZoneName("");
                  setZoneColor("#8A33A6");
                }}
                style={{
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
                onClick={handleStartDrawingWithName}
                style={{
                  padding: "8px 16px",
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
                Commencer le dessin
              </button>
            </div>
          </div>
        ) : (
          <div style={{ 
            padding: "16px", 
            background: securityZones.length > 0 ? "#f0f9f0" : "#f5f5f5", 
            borderRadius: "8px",
            border: securityZones.length > 0 ? "2px solid #4CAF50" : "2px dashed #ccc",
            marginBottom: "16px"
          }}>
            <p style={{ color: "#555", margin: 0 }}>
              {securityZones.length === 0
                ? "📍 Définissez au moins une géométrie (zone ou parcours) pour votre événement."
                : `✓ ${securityZones.length} géométrie${securityZones.length > 1 ? 's' : ''} créée${securityZones.length > 1 ? 's' : ''}. Vous pouvez en ajouter d'autres ou créer l'événement.`}
            </p>
          </div>
        )}
      </div>

      <div
        style={{
          display: "flex",
          gap: "12px",
          justifyContent: "flex-end",
          marginTop: "16px",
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
        
        {!showNameInput && !isZoneDrawingMode && (
          <button
            type="button"
            onClick={handleAddZone}
            style={{
              padding: "10px 20px",
              background: "#8A33A6",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            {securityZones.length === 0 ? "Ajouter une géométrie" : "Ajouter une autre géométrie"}
          </button>
        )}

        {securityZones.length > 0 && !showNameInput && !isZoneDrawingMode && (
          <Form
            method="POST"
            style={{
              display: "inline",
              position: "relative",
              zIndex: 2000,
            }}
          >
            <input type="hidden" name="intent" value={isEditMode ? "update-event" : "create-event"} />
            <input type="hidden" name="name" value={name} />
            <input type="hidden" name="startDate" value={startDate} />
            <input type="hidden" name="endDate" value={endDate} />
            <input type="hidden" name="description" value={description} />
            <input type="hidden" name="securityZones" value={JSON.stringify(securityZones)} />
            <button
              type="submit"
              style={{
                padding: "12px 24px",
                background: "#4CAF50",
                color: "white",
                border: "2px solid #45A049",
                borderRadius: "6px",
                cursor: "pointer",
                fontWeight: "bold",
                fontSize: "15px",
                position: "relative",
                zIndex: 2000,
                boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
              }}
            >
              ✓ {isEditMode ? "Mettre à jour" : "Créer l'événement"}
            </button>
          </Form>
        )}
      </div>
    </div>
  );
}
