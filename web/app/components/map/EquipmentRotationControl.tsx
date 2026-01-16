import { useState } from "react";
import type { BackendEquipment } from "./types";

interface EquipmentRotationControlProps {
  equipment: BackendEquipment;
  onRotate: (angle: number) => void;
  onSave: () => void;
  onCancel: () => void;
}

export function EquipmentRotationControl({
  equipment,
  onRotate,
  onSave,
  onCancel,
}: EquipmentRotationControlProps) {
  const [angle, setAngle] = useState(0);

  const handleAngleChange = (newAngle: number) => {
    setAngle(newAngle);
    onRotate(newAngle);
  };

  const rotate = (delta: number) => {
    const newAngle = angle + delta;
    handleAngleChange(newAngle);
  };

  return (
    <div
      style={{
        position: "absolute",
        bottom: "80px",
        left: "50%",
        transform: "translateX(-50%)",
        backgroundColor: "white",
        padding: "20px",
        borderRadius: "12px",
        boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
        zIndex: 1000,
        minWidth: "400px",
      }}
    >
      <div style={{ marginBottom: "15px", fontWeight: "bold", fontSize: "16px" }}>
        🔄 Pivoter l'équipement
      </div>

      <div style={{ marginBottom: "15px", fontSize: "14px", color: "#666" }}>
        Équipement : {equipment.type?.name || `Type ${equipment.typeId}`}
        <br />
        {equipment.elements} élément(s)
        {equipment.elementLength && ` × ${equipment.elementLength}m`}
      </div>

      {/* Contrôles de rotation par boutons */}
      <div
        style={{
          display: "flex",
          gap: "10px",
          marginBottom: "15px",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <button
          onClick={() => rotate(-45)}
          style={{
            padding: "8px 12px",
            backgroundColor: "#8A33A6",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "500",
          }}
          title="Pivoter de -45°"
        >
          ↶ -45°
        </button>
        <button
          onClick={() => rotate(-15)}
          style={{
            padding: "8px 12px",
            backgroundColor: "#8A33A6",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "500",
          }}
          title="Pivoter de -15°"
        >
          ↶ -15°
        </button>
        <button
          onClick={() => rotate(-5)}
          style={{
            padding: "8px 12px",
            backgroundColor: "#8A33A6",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "500",
          }}
          title="Pivoter de -5°"
        >
          ↶ -5°
        </button>
        <button
          onClick={() => rotate(5)}
          style={{
            padding: "8px 12px",
            backgroundColor: "#8A33A6",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "500",
          }}
          title="Pivoter de +5°"
        >
          +5° ↷
        </button>
        <button
          onClick={() => rotate(15)}
          style={{
            padding: "8px 12px",
            backgroundColor: "#8A33A6",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "500",
          }}
          title="Pivoter de +15°"
        >
          +15° ↷
        </button>
        <button
          onClick={() => rotate(45)}
          style={{
            padding: "8px 12px",
            backgroundColor: "#8A33A6",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "500",
          }}
          title="Pivoter de +45°"
        >
          +45° ↷
        </button>
      </div>

      {/* Slider de rotation précise */}
      <div style={{ marginBottom: "15px" }}>
        <label
          htmlFor="rotation-slider"
          style={{
            display: "block",
            marginBottom: "8px",
            fontSize: "14px",
            fontWeight: "500",
          }}
        >
          Angle : {angle.toFixed(0)}°
        </label>
        <input
          id="rotation-slider"
          type="range"
          min="-180"
          max="180"
          step="1"
          value={angle}
          onChange={(e) => handleAngleChange(Number(e.target.value))}
          style={{
            width: "100%",
            accentColor: "#8A33A6",
          }}
        />
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "12px",
            color: "#999",
            marginTop: "4px",
          }}
        >
          <span>-180°</span>
          <span>0°</span>
          <span>+180°</span>
        </div>
      </div>

      {/* Bouton de réinitialisation */}
      <div style={{ marginBottom: "15px", textAlign: "center" }}>
        <button
          onClick={() => handleAngleChange(0)}
          style={{
            padding: "8px 16px",
            backgroundColor: "#f0f0f0",
            color: "#333",
            border: "1px solid #ddd",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "500",
          }}
        >
          🔄 Réinitialiser (0°)
        </button>
      </div>

      {/* Boutons d'action */}
      <div
        style={{
          display: "flex",
          gap: "10px",
          justifyContent: "flex-end",
        }}
      >
        <button
          onClick={onCancel}
          style={{
            padding: "10px 20px",
            backgroundColor: "#f0f0f0",
            color: "#333",
            border: "1px solid #ddd",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "500",
          }}
        >
          Annuler
        </button>
        <button
          onClick={onSave}
          style={{
            padding: "10px 20px",
            backgroundColor: "#8A33A6",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "600",
          }}
        >
          ✓ Sauvegarder
        </button>
      </div>
    </div>
  );
}
