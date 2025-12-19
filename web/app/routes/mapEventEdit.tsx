import { useLoaderData, Form, redirect, useNavigate } from "react-router";
import type { LoaderFunctionArgs, ActionFunctionArgs } from "react-router";
import { API_BASE_URL } from "~/components/map/constants";
import { useState } from "react";
import { DateCalendar } from "~/components/map/DateCalendar";
import { DraggableModal } from "~/components/common/DraggableModal";

export async function loader({ params }: LoaderFunctionArgs) {
  const id = params.eventId!;
  const res = await fetch(`${API_BASE_URL}/projects/${id}`);
  if (!res.ok) throw new Error("Projet introuvable");

  return { project: await res.json(), eventId: id };
}

export async function action({ params, request }: ActionFunctionArgs) {
  const id = params.eventId!;
  const formData = await request.formData();

  const updated = {
    name: formData.get("name"),
    description: formData.get("description"),
    endDate: formData.get("endDate"),
  };

  await fetch(`${API_BASE_URL}/projects/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updated),
  });

  return redirect(`/map?eventId=${id}&_r=${Date.now()}`);
}

export default function EditEvent() {
  const { project, eventId } = useLoaderData<typeof loader>();
  const navigate = useNavigate();

  const [date, setDate] = useState(
    project.endDate ? project.endDate.slice(0, 10) : ""
  );

  return (
    <DraggableModal
      isOpen={true}
      onClose={() => navigate(`/map?eventId=${eventId}`)}
      title="Modifier l'événement"
      width="460px"
    >
      <Form method="post">
        <label style={{ fontWeight: 600, color: "#000" }}>Nom</label>
            <input
              name="name"
              defaultValue={project.name}
              required
              style={{
                width: "100%",
                marginTop: 6,
                marginBottom: 16,
                padding: "12px",
                borderRadius: 10,
                border: "1px solid #ccc",
                fontSize: "15px",
                color: "#000"
              }}
            />

           
            <label style={{ fontWeight: 600 }}>Date</label>
            <input type="hidden" name="endDate" value={date} />

           
            <div onClick={(e) => e.stopPropagation()}>
              <DateCalendar selectedDate={date} onSelect={(d) => setDate(d)} />
            </div>

            <label style={{ fontWeight: 600 }}>Description</label>
            <textarea
              name="description"
              defaultValue={project.description || ""}
              rows={3}
              style={{
                width: "100%",
                marginTop: 6,
                marginBottom: 20,
                padding: "12px",
                borderRadius: 10,
                border: "1px solid #ccc",
                fontSize: "15px",
              }}
            />

            <div style={{ display: "flex", gap: "12px", marginTop: "20px" }}>
              <button
                type="button"
                onClick={() => navigate(`/map?eventId=${eventId}`)}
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
                Sauvegarder
              </button>
            </div>

          </Form>
    </DraggableModal>
  );
}
