import { useLoaderData, Form, redirect, useNavigate, useSearchParams } from "react-router";
import type { Route } from "./+types/map.events.$eventId.edit";
import { API_BASE_URL } from "~/components/map/constants";
import { useState } from "react";
import { DateCalendar } from "~/components/map/DateCalendar";
import { DraggableModal } from "~/components/common/DraggableModal";

export async function loader({ params }: Route.LoaderArgs) {
  const id = params.eventId!;
  const res = await fetch(`${API_BASE_URL}/events/${id}`);
  if (!res.ok) throw new Error("Événement introuvable");

  return { event: await res.json(), eventId: id };
}

export async function clientLoader({ serverLoader }: Route.ClientLoaderArgs) {
  return serverLoader();
}

export async function action({ params, request }: Route.ActionArgs) {
  const id = params.eventId!;
  const formData = await request.formData();

  const updated = {
    title: formData.get("title"),
    description: formData.get("description"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
  };

  await fetch(`${API_BASE_URL}/events/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updated),
  });

  return redirect(`/map?eventId=${id}&_r=${Date.now()}`);
}

export default function EditEventFromMap() {
  const { event, eventId } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [startDate, setStartDate] = useState(
    event?.startDate ? String(event.startDate).slice(0, 10) : "",
  );
  const [endDate, setEndDate] = useState(
    event?.endDate ? String(event.endDate).slice(0, 10) : "",
  );

  const handleClose = () => {
    const params = new URLSearchParams(searchParams);
    params.set("eventId", eventId);
    navigate(`/map?${params.toString()}`);
  };

  return (
    <DraggableModal
      isOpen={true}
      onClose={handleClose}
      title="Modifier l'événement"
      width="500px"
    >
      <Form method="post">
        <label
          style={{
            fontWeight: 600,
            color: "#000",
            display: "block",
            marginBottom: "6px",
          }}
        >
          Nom de l'événement
        </label>
        <input
          name="title"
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
          Date de début
        </label>
        <input type="hidden" name="startDate" value={startDate} />
        <div onClick={(e) => e.stopPropagation()} style={{ marginBottom: 16 }}>
          <DateCalendar
            selectedDate={startDate}
            onSelect={(d) => setStartDate(d)}
          />
        </div>

        <label
          style={{
            fontWeight: 600,
            color: "#000",
            display: "block",
            marginBottom: "6px",
          }}
        >
          Date de fin
        </label>
        <input type="hidden" name="endDate" value={endDate} />
        <div onClick={(e) => e.stopPropagation()} style={{ marginBottom: 16 }}>
          <DateCalendar
            selectedDate={endDate}
            onSelect={(d) => setEndDate(d)}
          />
        </div>

        <label
          style={{
            fontWeight: 600,
            color: "#000",
            display: "block",
            marginBottom: "6px",
          }}
        >
          Description (optionnelle)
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
          }}
        />

        <div style={{ display: "flex", gap: "12px", marginTop: "20px" }}>
          <button
            type="button"
            onClick={handleClose}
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
