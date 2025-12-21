import { Form, useSearchParams, useNavigate } from "react-router";
import { redirect } from "react-router";
import type { Route } from "./+types/projectSelection.events.new";
import { API_BASE_URL } from "~/components/map/constants";
import { ZoneDrawingMap } from "~/components/map/ZoneDrawingMap";
import { DraggableModal } from "~/components/common/DraggableModal";

export async function action({ request }: Route.ActionArgs) {
    const formData = await request.formData();
    const intent = formData.get("intent");

    if (intent === "create-event") {
        const geometryStr = formData.get("geometry") as string;
        
        if (!geometryStr) {
            return null;
        }
        
        const geometry = JSON.parse(geometryStr);

        const eventResponse = await fetch(`${API_BASE_URL}/events`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                title: formData.get("name"),
                description: formData.get("description") || "",
                startDate: formData.get("startDate"),
                endDate: formData.get("endDate"),
                firstGeometry: geometry
            })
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
    const geometry = searchParams.get("geometry") || "";

    const handleClose = () => {
        navigate("..", { relative: "path" });
    };

    const goToNextStep = () => {
        const params = new URLSearchParams(searchParams);
        params.set("step", (step + 1).toString());
        setSearchParams(params);
    };

    const goToPreviousStep = () => {
        const params = new URLSearchParams(searchParams);
        params.set("step", (step - 1).toString());
        setSearchParams(params);
    };

    return (
        <DraggableModal
            isOpen={true}
            onClose={handleClose}
            title={`Nouvel événement - Étape ${step}/4`}
            width="600px"
            maxHeight="90vh"
        >

                {step === 1 && (
                    <Form method="POST" onSubmit={(e) => {
                        e.preventDefault();
                        const formData = new FormData(e.currentTarget);
                        const eventName = formData.get("name") as string;
                        
                        // Validation: nom doit avoir au moins 2 caractères
                        if (eventName && eventName.trim().length >= 2) {
                            const params = new URLSearchParams(searchParams);
                            params.set("name", eventName.trim());
                            params.set("step", "2");
                            setSearchParams(params);
                        } else {
                            alert("Le nom du projet doit contenir au moins 2 caractères.");
                        }
                    }}>
                        <div style={{ marginBottom: "20px" }}>
                            <label style={{ display: "block", marginBottom: "8px", fontWeight: "bold", color: "#000" }}>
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
                                    color: "black"
                                }}
                                placeholder="Ex: Marathon de Strasbourg 2026"
                            />
                        </div>
                        <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end" }}>
                            <button
                                type="button"
                                onClick={handleClose}
                                style={{
                                    padding: "10px 20px",
                                    background: "#e0e0e0",
                                    color: "#2E2E2E",
                                    border: "none",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                    fontWeight: "bold"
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
                                    fontWeight: "bold"
                                }}
                            >
                                Suivant
                            </button>
                        </div>
                    </Form>
                )}

                {step === 2 && (
                    <Form method="POST" onSubmit={(e) => {
                        e.preventDefault();
                        const formData = new FormData(e.currentTarget);
                        const start = formData.get("startDate") as string;
                        const end = formData.get("endDate") as string;
                        
                        // Validation: date de fin doit être >= date de début
                        if (start && end) {
                            const startDate = new Date(start);
                            const endDate = new Date(end);
                            
                            if (endDate < startDate) {
                                alert("La date de fin doit être postérieure ou égale à la date de début.");
                                return;
                            }
                        }
                        
                        const params = new URLSearchParams(searchParams);
                        params.set("startDate", start);
                        params.set("endDate", end);
                        params.set("step", "3");
                        setSearchParams(params);
                    }}>
                        <div style={{ marginBottom: "20px" }}>
                            <label style={{ display: "block", marginBottom: "8px", fontWeight: "bold", color: "#000" }}>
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
                                    color: "black"
                                }}
                            />
                        </div>
                        <div style={{ marginBottom: "20px" }}>
                            <label style={{ display: "block", marginBottom: "8px", fontWeight: "bold", color: "#000" }}>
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
                                    color: "black"
                                }}
                            />
                        </div>
                        <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end" }}>
                            <button
                                type="button"
                                onClick={goToPreviousStep}
                                style={{
                                    padding: "10px 20px",
                                    background: "#e0e0e0",
                                    color: "#2E2E2E",
                                    border: "none",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                    fontWeight: "bold"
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
                                    fontWeight: "bold"
                                }}
                            >
                                Suivant
                            </button>
                        </div>
                    </Form>
                )}

                {step === 3 && (
                    <Form method="POST" onSubmit={(e) => {
                        e.preventDefault();
                        const formData = new FormData(e.currentTarget);
                        const desc = formData.get("description") as string;
                        const params = new URLSearchParams(searchParams);
                        params.set("description", desc);
                        params.set("step", "4");
                        setSearchParams(params);
                    }}>
                        <div style={{ marginBottom: "20px" }}>
                            <label style={{ display: "block", marginBottom: "8px", fontWeight: "bold", color: "#000" }}>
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
                                    color: "black"
                                }}
                                placeholder="Décrivez votre événement..."
                            />
                        </div>
                        <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end" }}>
                            <button
                                type="button"
                                onClick={goToPreviousStep}
                                style={{
                                    padding: "10px 20px",
                                    background: "#e0e0e0",
                                    color: "#2E2E2E",
                                    border: "none",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                    fontWeight: "bold"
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
                                    fontWeight: "bold"
                                }}
                            >
                                Suivant
                            </button>
                        </div>
                    </Form>
                )}

                {step === 4 && (
                    <div>
                        <div style={{ marginBottom: "20px" }}>
                            <p style={{ marginBottom: "16px", color: "#555", fontWeight: "bold" }}>
                                Définissez la zone à sécuriser en cliquant sur la carte (terminez avec le premier point).
                            </p>
                            <ZoneDrawingMap
                                onZoneDrawn={(coords) => {
                                    // coords est le tableau de coordonnées [lng, lat][]
                                    // Créer un objet GeoJSON Polygon complet
                                    const geoJson = {
                                        type: "Polygon",
                                        coordinates: [coords]
                                    };
                                    const params = new URLSearchParams(searchParams);
                                    params.set("geometry", JSON.stringify(geoJson));
                                    setSearchParams(params);
                                }}
                                initialZone={geometry && geometry.trim() ? (() => {
                                    try {
                                        const parsed = JSON.parse(geometry);
                                        // parsed est un GeoJSON Polygon {type, coordinates}
                                        // coordinates[0] est le premier anneau (exterior ring)
                                        return parsed.coordinates?.[0] || undefined;
                                    } catch {
                                        return undefined;
                                    }
                                })() : undefined}
                            />
                        </div>
                        <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", marginTop: "16px" }}>
                            <button
                                type="button"
                                onClick={goToPreviousStep}
                                style={{
                                    padding: "10px 20px",
                                    background: "#e0e0e0",
                                    color: "#2E2E2E",
                                    border: "none",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                    fontWeight: "bold"
                                }}
                            >
                                Retour
                            </button>
                            {geometry && (
                                <Form method="POST" style={{ display: "inline", position: "relative", zIndex: 2000 }}>
                                    <input type="hidden" name="intent" value="create-event" />
                                    <input type="hidden" name="name" value={name} />
                                    <input type="hidden" name="startDate" value={startDate} />
                                    <input type="hidden" name="endDate" value={endDate} />
                                    <input type="hidden" name="description" value={description} />
                                    <input type="hidden" name="geometry" value={geometry} />
                                    <button
                                        type="submit"
                                        style={{
                                            padding: "10px 20px",
                                            background: "#8A33A6",
                                            color: "white",
                                            border: "none",
                                            borderRadius: "6px",
                                            cursor: "pointer",
                                            fontWeight: "bold",
                                            position: "relative",
                                            zIndex: 2000
                                        }}
                                    >
                                        Créer l'événement
                                    </button>
                                </Form>
                            )}
                        </div>
                    </div>
                )}
        </DraggableModal>
    );
}
