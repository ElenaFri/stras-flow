import { Form, useSearchParams, useNavigate } from "react-router";
import { redirect } from "react-router";
import type { ActionFunctionArgs } from "react-router";
import { API_BASE_URL } from "~/components/map/constants";

export async function action({ request }: ActionFunctionArgs) {
    const formData = await request.formData();
    const intent = formData.get("intent");

    if (intent === "create-event") {
        const geometryStr = formData.get("geometry") as string;
        
        if (!geometryStr) {
            return null;
        }
        
        const geometry = JSON.parse(geometryStr);

        const projectResponse = await fetch(`${API_BASE_URL}/projects`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                name: formData.get("name"),
                startDate: formData.get("startDate"),
                endDate: formData.get("endDate"),
                date: new Date().toISOString(),
                firstGeometry: {
                    type: "polygon",
                    data: geometry
                }
            })
        });

        if (!projectResponse.ok) {
            return null;
        }

        const newProject = await projectResponse.json();

        return redirect(`/map?eventId=${newProject.id}`);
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
    const isDrawing = searchParams.get("drawing") === "true";

    const handleClose = () => {
        navigate("/map");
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

    const startDrawing = () => {
        const params = new URLSearchParams(searchParams);
        params.set("drawing", "true");
        params.set("polygonPoints", "[]");
        setSearchParams(params);
    };

    const saveGeometry = (coords: any) => {
        const params = new URLSearchParams(searchParams);
        params.delete("drawing");
        params.set("geometry", JSON.stringify({
            type: "Polygon",
            coordinates: [coords]
        }));
        setSearchParams(params);
    };

    // Ne pas afficher le modal pendant le dessin
    if (isDrawing) {
        return null;
    }

    return (
        <div
            style={{
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: "rgba(0, 0, 0, 0.5)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 1000
            }}
            onClick={handleClose}
        >
            <div
                style={{
                    background: "white",
                    borderRadius: "12px",
                    padding: "24px",
                    maxWidth: "500px",
                    width: "90%",
                    boxShadow: "0 8px 32px rgba(0,0,0,0.3)"
                }}
                onClick={(e) => e.stopPropagation()}
            >
                <div style={{
                    background: "#C997EA",
                    color: "#2E2E2E",
                    padding: "16px",
                    margin: "-24px -24px 20px -24px",
                    borderRadius: "12px 12px 0 0",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center"
                }}>
                    <h2 style={{ margin: 0, fontSize: "18px", fontWeight: "bold" }}>
                        Nouveau projet - Étape {step}/4
                    </h2>
                    <button
                        onClick={handleClose}
                        style={{
                            background: "none",
                            border: "none",
                            fontSize: "24px",
                            cursor: "pointer",
                            padding: "0",
                            color: "#2E2E2E",
                            lineHeight: "1"
                        }}
                    >
                        ×
                    </button>
                </div>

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
                            <label style={{ display: "block", marginBottom: "8px", fontWeight: "bold" }}>
                                Nom du projet *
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
                            <label style={{ display: "block", marginBottom: "8px", fontWeight: "bold" }}>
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
                            <label style={{ display: "block", marginBottom: "8px", fontWeight: "bold" }}>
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
                            <label style={{ display: "block", marginBottom: "8px", fontWeight: "bold" }}>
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
                                placeholder="Décrivez votre projet..."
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
                            <p style={{ marginBottom: "16px", color: "#555" }}>
                                Définissez la zone de votre projet en cliquant sur la carte pour créer un polygone.
                            </p>
                            {geometry && (
                                <div style={{
                                    padding: "12px",
                                    background: "#f0f9f0",
                                    borderRadius: "8px",
                                    marginBottom: "16px"
                                }}>
                                    <p style={{ margin: 0, color: "#8A33A6", fontWeight: "bold" }}>
                                        ✓ Zone définie
                                    </p>
                                </div>
                            )}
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
                            {!geometry && (
                                <button
                                    type="button"
                                    onClick={startDrawing}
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
                                    Dessiner la zone
                                </button>
                            )}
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
                                        Créer le projet
                                    </button>
                                </Form>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
