import { Form } from "react-router";
import { toast } from "~/utils/toast";

interface EventFormStep2Props {
  startDate: string;
  endDate: string;
  searchParams: URLSearchParams;
  onNext: (params: URLSearchParams) => void;
  onBack: () => void;
}

export function EventFormStep2({
  startDate,
  endDate,
  searchParams,
  onNext,
  onBack,
}: EventFormStep2Props) {
  return (
    <Form
      method="POST"
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const start = formData.get("startDate") as string;
        const end = formData.get("endDate") as string;

        // Validation: date de fin doit être >= date de début
        if (start && end) {
          const startDate = new Date(start);
          const endDate = new Date(end);

          if (endDate < startDate) {
            toast.warning(
              "La date de fin doit être postérieure ou égale à la date de début.",
            );
            return;
          }
        }

        const params = new URLSearchParams(searchParams);
        params.set("startDate", start);
        params.set("endDate", end);
        params.set("step", "3");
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
          Date de début *
        </label>
        <input
          type="date"
          name="startDate"
          defaultValue={startDate}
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
        />
      </div>
      <div style={{ marginBottom: "20px" }}>
        <label
          style={{
            display: "block",
            marginBottom: "8px",
            fontWeight: "bold",
          }}
        >
          Date de fin *
        </label>
        <input
          type="date"
          name="endDate"
          defaultValue={endDate}
          required
          style={{
            width: "100%",
            padding: "10px",
            border: "2px solid #8A33A6",
            borderRadius: "8px",
            fontSize: "14px",
            color: "black",
          }}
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
