import React, { useState } from "react";
import { API_BASE_URL } from "~/components/map/constants";
import { DraggableModal } from "~/components/common/DraggableModal";
import { toast } from "~/utils/toast";

interface CreateTeamModalProps {
  onClose: () => void;
  onSuccess: () => void;
  eventId: number;
}

export function CreateTeamModal({
  onClose,
  onSuccess,
  eventId,
}: CreateTeamModalProps) {
  const [name, setName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.warning("Le nom de l'équipe est obligatoire");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/teams`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          eventId: eventId,
        }),
      });

      if (response.ok) {
        onSuccess();
      } else {
        toast.error("Erreur lors de la création de l'équipe");
      }
    } catch (error) {
      console.error("Erreur:", error);
      toast.error("Erreur lors de la création de l'équipe");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DraggableModal
      isOpen={true}
      onClose={onClose}
      title="Nouvelle équipe"
      width="500px"
    >
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: "1rem" }}>
          <label
            style={{
              display: "block",
              marginBottom: "0.5rem",
              fontWeight: "500",
              color: "#000",
            }}
          >
            Nom de l'équipe *
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Ex: Alpha, Bravo, Charlie, Delta..."
            style={{
              width: "100%",
              padding: "0.5rem",
              border: "1px solid #ddd",
              borderRadius: "4px",
              fontSize: "1rem",
              color: "#000",
            }}
          />
        </div>

        <div
          style={{
            display: "flex",
            gap: "1rem",
            justifyContent: "flex-end",
            marginTop: "1.5rem",
          }}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            style={{
              padding: "0.5rem 1rem",
              backgroundColor: "#f5f5f5",
              border: "1px solid #ddd",
              borderRadius: "4px",
              cursor: isSubmitting ? "not-allowed" : "pointer",
              fontSize: "1rem",
              color: "#000",
            }}
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              padding: "0.5rem 1rem",
              backgroundColor: "#58A84C",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: isSubmitting ? "not-allowed" : "pointer",
              fontSize: "1rem",
              opacity: isSubmitting ? 0.6 : 1,
            }}
          >
            {isSubmitting ? "Création..." : "Créer l'équipe"}
          </button>
        </div>
      </form>
    </DraggableModal>
  );
}
