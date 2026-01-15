import { Form, useNavigation, useActionData } from "react-router";
import { useEffect } from "react";
import type { BackendEquipment, FrontendEquipmentType } from "./types";
import { DraggableModal } from "../common/DraggableModal";
import type { Route } from "+types/EquipmentDeleteModal";
import { API_BASE_URL } from "~/components/map/constants";

export interface EquipmentDeleteModalProps {
  equipment: BackendEquipment;
  equipmentType: FrontendEquipmentType | undefined;
  onClose: () => void;
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "delete-equipment") {
    const equipmentId = formData.get("equipmentId");

    try {
      const response = await fetch(`${API_BASE_URL}/equipments/${equipmentId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        return {
          error: errorData.message || `Erreur lors de la suppression: ${response.statusText}`,
        };
      }

      // Retourner succès pour fermer le modal et recharger
      return { success: true };
    } catch (error) {
      console.error("Erreur lors de la suppression:", error);
      return {
        error: error instanceof Error ? error.message : "Erreur lors de la suppression",
      };
    }
  }

  return null;
}
export function EquipmentDeleteModal({
  equipment,
  equipmentType,
  onClose,
}: EquipmentDeleteModalProps) {
  const navigation = useNavigation();
  const actionData = useActionData<typeof action>();
  const isDeleting = navigation.state === "submitting";
  const typeLabel = equipmentType?.label || "Équipement";

  // Fermer le modal et recharger après suppression réussie
  useEffect(() => {
    if (actionData?.success) {
      onClose();
      setTimeout(() => window.location.reload(), 100);
    }
  }, [actionData, onClose]);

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

        <Form method="POST" action="/map">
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
