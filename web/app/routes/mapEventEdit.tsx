import { useLoaderData, Form, redirect, useNavigate } from "react-router";
import type { LoaderFunctionArgs, ActionFunctionArgs } from "react-router";
import { API_BASE_URL } from "~/components/map/constants";
import { useState } from "react";
import { DateCalendar } from "~/components/map/DateCalendar";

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
    <div
      onClick={() => navigate(`/map?eventId=${eventId}`)}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.45)",
        backdropFilter: "blur(4px)",
        zIndex: 5000,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "460px",
          maxWidth: "90%",
          background: "white",
          borderRadius: "16px",
          overflow: "hidden",
          boxShadow: "0 12px 40px rgba(0,0,0,0.25)",
        }}
      >
       
        <div
          style={{
            background: "linear-gradient(135deg, #8A33A6, #B06BCC)",
            padding: "18px 22px",
            color: "white",
            fontWeight: "700",
            fontSize: "18px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
          }}
        >
          Modifier l’événement
        </div>

     
        <div style={{ padding: "26px" }}>
          <Form method="post">

            <label style={{ fontWeight: 600 }}>Nom</label>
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

            <button
              type="submit"
              style={{
                width: "100%",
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

          </Form>
        </div>
      </div>
    </div>
  );
}
