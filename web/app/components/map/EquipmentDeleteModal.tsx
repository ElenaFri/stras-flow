import { Form } from "react-router";
import { useState } from "react";
import type { BackendEquipment, FrontendEquipmentType } from "./types";
import { DraggableModal } from "../common/DraggableModal";

export interface EquipmentDeleteModalProps {
  equipment: BackendEquipment;
  equipmentType: FrontendEquipmentType | undefined;
  poiName: string;
  onClose: () => void;
}

export function EquipmentDeleteModal({
  equipment,
  equipmentType,
  poiName,
  onClose,
}: EquipmentDeleteModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const typeLabel = equipmentType?.label || "Équipement";

  return (
    <DraggableModal
      isOpen={true}
      onClose={onClose}
      title="Supprimer l'équipement"
      width="350px"
    >
      <div style={{ color: "#000" }}>
        <div style={{ marginBottom: "12px", fontSize: "14px" }}>
          <p style={{ marginBottom: "6px" }}>
            <strong>Type :</strong> {typeLabel}
          </p>
          <p style={{ marginBottom: "6px" }}>
            <strong>POI :</strong> {poiName}
          </p>
          <p style={{ marginBottom: "6px" }}>
            <strong>Éléments :</strong> {equipment.elements}
          </p>
          {equipment.elementLength && (
            <p style={{ marginBottom: "6px" }}>
              <strong>Longueur/élément :</strong> {equipment.elementLength}m
            </p>
          )}
        </div>

        <p style={{ marginBottom: "16px", color: "#d32f2f", fontSize: "14px" }}>
          Êtes-vous sûr de vouloir supprimer cet équipement ? Cette action est
          irréversible.
        </p>

        <Form method="post" action="/map">
          <input type="hidden" name="intent" value="delete-equipment" />
          <input type="hidden" name="equipmentId" value={equipment.id} />

          <div
            style={{
              display: "flex",
              gap: "8px",
              justifyContent: "flex-end",
            }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              style={{
                padding: "6px 12px",
                border: "1px solid #ccc",
                borderRadius: "4px",
                backgroundColor: "white",
                color: "#000",
                fontSize: "14px",
                cursor: isDeleting ? "not-allowed" : "pointer",
                opacity: isDeleting ? 0.6 : 1,
              }}
            >
              Annuler
            </button>

            <button
              type="submit"
              disabled={isDeleting}
              onClick={() => setIsDeleting(true)}
              style={{
                padding: "6px 12px",
                border: "none",
                borderRadius: "4px",
                backgroundColor: "#d32f2f",
                color: "white",
                fontSize: "14px",
                cursor: isDeleting ? "not-allowed" : "pointer",
                opacity: isDeleting ? 0.6 : 1,
              }}
            >
              {isDeleting ? "Suppression..." : "Supprimer"}
            </button>
          </div>
        </Form>
      </div>
    </DraggableModal>
  );
}
