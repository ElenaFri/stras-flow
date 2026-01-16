import { useLoaderData, redirect, useNavigate, useSearchParams } from "react-router";
import type { Route } from "./+types/map.events.$eventId.edit";
import { API_BASE_URL } from "~/components/map/constants";
import { EventEditForm } from "~/components/events/EventEditForm";

export async function loader({ params }: Route.LoaderArgs) {
  const id = params.eventId!;
  const res = await fetch(`${API_BASE_URL}/events/${id}`);
  if (!res.ok) throw new Error("Événement introuvable");

  const event = await res.json();
  
  // Charger les zones de sécurité existantes
  const zonesRes = await fetch(`${API_BASE_URL}/events/${id}/security-zones`);
  const existingZones = zonesRes.ok ? await zonesRes.json() : [];

  return { event, eventId: id, existingZones };
}

export async function clientLoader({ serverLoader }: Route.ClientLoaderArgs) {
  return serverLoader();
}

export async function action({ params, request }: Route.ActionArgs) {
  const id = params.eventId!;
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "update-event") {
    const securityZonesStr = formData.get("newSecurityZones") as string;
    const securityZones = securityZonesStr ? JSON.parse(securityZonesStr) : [];

    const updated = {
      title: formData.get("name"),
      description: formData.get("description"),
      startDate: formData.get("startDate"),
      endDate: formData.get("endDate"),
      securityZones,
    };

    await fetch(`${API_BASE_URL}/events/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated),
    });

    return redirect(`/map?eventId=${id}&_r=${Date.now()}`);
  }

  return null;
}

export default function EditEventFromMap() {
  const { event, eventId, existingZones } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const isDrawing = searchParams.get("drawing") === "true";

  const handleClose = () => {
    navigate(`/map?eventId=${eventId}`);
  };

  // Ne pas afficher le modal pendant le dessin - permettre le dessin sur la carte principale
  if (isDrawing) {
    return null;
  }

  return (
    <EventEditForm
      event={event}
      eventId={eventId}
      existingZones={existingZones}
      searchParams={searchParams}
      onClose={handleClose}
      onZonesUpdate={setSearchParams}
    />
  );
}
