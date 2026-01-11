import { Form } from "react-router";
import { toast } from "~/utils/toast";
import { isValidEventName } from "~/utils/validators";

interface EventFormStep1Props {
  name: string;
  searchParams: URLSearchParams;
  onNext: (params: URLSearchParams) => void;
  onCancel: () => void;
}

export function EventFormStep1({
  name,
  searchParams,
  onNext,
  onCancel,
}: EventFormStep1Props) {
  return (
    <Form
      method="POST"
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const eventName = formData.get("name") as string;

        // Validation: nom doit avoir au moins 2 caractères
        if (eventName && isValidEventName(eventName)) {
          const params = new URLSearchParams(searchParams);
          params.set("name", eventName.trim());
          params.set("step", "2");
          onNext(params);
        } else {
          toast.warning("Le nom de l'événement doit contenir au moins 2 caractères.");
        }
      }}
    >
      <div style={{ marginBottom: "20px" }}>
        <label
          style={{
            display: "block",
            marginBottom: "8px",
            fontWeight: "bold",
          }}
        >
          Nom de l'événement *
        </label>
        <input
          type="text"
          name="name"
          defaultValue={name}
          required
          autoFocus
          style={{
            width: "100%",
            padding: "10px",
            border: "2px solid #8A33A6",
            borderRadius: "8px",
            fontSize: "14px",
            color: "black",
          }}
          placeholder="Ex: Marathon de Strasbourg 2026"
        />
      </div>
      <div
        style={{
          display: "flex",
          gap: "12px",
          justifyContent: "flex-end",
        }}
      >
        <button
          type="button"
          onClick={onCancel}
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
          Annuler
        </button>
        <button
          type="submit"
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
          Suivant
        </button>
      </div>
    </Form>
  );
}
