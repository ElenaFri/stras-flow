import { Form } from "react-router";

interface EventFormStep3Props {
  description: string;
  searchParams: URLSearchParams;
  onNext: (params: URLSearchParams) => void;
  onBack: () => void;
}

export function EventFormStep3({
  description,
  searchParams,
  onNext,
  onBack,
}: EventFormStep3Props) {
  return (
    <Form
      method="POST"
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const desc = formData.get("description") as string;
        const params = new URLSearchParams(searchParams);
        params.set("description", desc);
        params.set("step", "4");
        onNext(params);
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
          Description (optionnelle)
        </label>
        <textarea
          name="description"
          defaultValue={description}
          autoFocus
          rows={4}
          style={{
            width: "100%",
            padding: "10px",
            border: "2px solid #8A33A6",
            borderRadius: "8px",
            fontSize: "14px",
            resize: "vertical",
            color: "black",
          }}
          placeholder="Décrivez votre événement..."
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
