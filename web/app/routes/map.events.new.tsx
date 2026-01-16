import { useSearchParams, useNavigate, redirect } from "react-router";
import type { Route } from "./+types/map.events.new";
import { API_BASE_URL } from "~/components/map/constants";
import { EventModalWrapper } from "~/components/events/EventModalWrapper";
import { EventFormStep1 } from "~/components/events/EventFormStep1";
import { EventFormStep2 } from "~/components/events/EventFormStep2";
import { EventFormStep3 } from "~/components/events/EventFormStep3";
import { EventFormStep4 } from "~/components/events/EventFormStep4";

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "create-event") {
    const securityZonesStr = formData.get("securityZones") as string;

    if (!securityZonesStr) {
      return null;
    }

    const securityZones = JSON.parse(securityZonesStr);

    const eventResponse = await fetch(`${API_BASE_URL}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: formData.get("name"),
        startDate: formData.get("startDate"),
        endDate: formData.get("endDate"),
        description: formData.get("description"),
        securityZones,
      }),
    });

    if (!eventResponse.ok) {
      return null;
    }

    const newEvent = await eventResponse.json();

    return redirect(`/map?eventId=${newEvent.id}`);
  }

  return null;
}

export default function CreateEvent() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const step = parseInt(searchParams.get("step") || "1");
  const name = searchParams.get("name") || "";
  const startDate = searchParams.get("startDate") || "";
  const endDate = searchParams.get("endDate") || "";
  const description = searchParams.get("description") || "";
  const securityZonesStr = searchParams.get("securityZones") || "[]";
  const securityZones = JSON.parse(securityZonesStr);
  const currentZoneName = searchParams.get("currentZoneName") || "";
  const isDrawing = searchParams.get("drawing") === "true";

  const handleClose = () => {
    // Nettoyer l'eventId quand on quitte le formulaire de création
    // pour éviter que le formulaire ne se réaffiche pas après annulation
    const params = new URLSearchParams(searchParams);
    params.delete("eventId");
    navigate(`/map?${params}`);
  };

  const goToPreviousStep = () => {
    const params = new URLSearchParams(searchParams);
    params.set("step", (step - 1).toString());
    setSearchParams(params);
  };

  const startDrawing = () => {
    const params = new URLSearchParams(searchParams);
    params.set("drawing", "true");
    params.set("polygonPoints", "[]");
    setSearchParams(params);
  };

  // Ne pas afficher le modal pendant le dessin
  if (isDrawing) {
    return null;
  }

  return (
    <EventModalWrapper step={step} onClose={handleClose}>
      {step === 1 && (
        <EventFormStep1
          name={name}
          searchParams={searchParams}
          onNext={setSearchParams}
          onCancel={handleClose}
        />
      )}

      {step === 2 && (
        <EventFormStep2
          startDate={startDate}
          endDate={endDate}
          searchParams={searchParams}
          onNext={setSearchParams}
          onBack={goToPreviousStep}
        />
      )}

      {step === 3 && (
        <EventFormStep3
          description={description}
          searchParams={searchParams}
          onNext={setSearchParams}
          onBack={goToPreviousStep}
        />
      )}

      {step === 4 && (
        <EventFormStep4
          name={name}
          startDate={startDate}
          endDate={endDate}
          description={description}
          securityZones={securityZones}
          currentZoneName={currentZoneName}
          onBack={goToPreviousStep}
          onStartDrawing={startDrawing}
          searchParams={searchParams}
          onZonesUpdate={setSearchParams}
        />
      )}
    </EventModalWrapper>
  );
}
