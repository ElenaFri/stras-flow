import { useLoaderData, useNavigate } from "react-router";
import { redirect } from "react-router";
import type { Route } from "./+types/map.events.$eventId";
import { API_BASE_URL } from "~/components/map/constants";

interface Event {
    id: number;
    title: string;
    startDate: string;
    endDate: string;
    description?: string;
    geometries?: Array<{
        id: number;
        type: string;
        data: any;
        points: Array<{
            id: number;
            name: string;
        }>;
    }>;
}

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
    const eventId = params.eventId;
    
    if (!eventId || isNaN(Number(eventId))) {
        throw redirect("/map");
    }

    const response = await fetch(`${API_BASE_URL}/events/${eventId}`);
    
    if (!response.ok) {
        throw redirect("/map");
    }

    const event: Event = await response.json();
    return { event };
}

export default function EventDetails() {
    const { event } = useLoaderData<typeof clientLoader>();
    const navigate = useNavigate();

    const handleBack = () => {
        // Retourner à la carte avec l'événement sélectionné
        navigate(`/map?eventId=${event.id}`);
    };

    const poiCount = event.geometries?.reduce((total: number, geom: any) => total + (geom.points?.length || 0), 0) || 0;
    const geometryCount = event.geometries?.length || 0;

    return (
        <div
            style={{
                height: "100vh",
                width: "100%",
                backgroundColor: "#f5f5f5",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden"
            }}
        >
            <div style={{
                background: "#58A84C",
                color: "white",
                padding: "20px 24px",
                display: "flex",
                alignItems: "center",
                gap: "16px",
                boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)"
            }}>
                <button
                    onClick={handleBack}
                    style={{
                        background: "rgba(255, 255, 255, 0.2)",
                        border: "none",
                        borderRadius: "50%",
                        width: "40px",
                        height: "40px",
                        cursor: "pointer",
                        color: "white",
                        fontSize: "20px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: "bold"
                    }}
                    title="Retour à la carte"
                >
                    ←
                </button>
                <div style={{ flex: 1 }}>
                    <h1 style={{ margin: "0 0 4px 0", fontSize: "24px", fontWeight: "bold" }}>
                        {event.title}
                    </h1>
                    {event.startDate && (
                        <p style={{ margin: 0, fontSize: "14px", opacity: 0.9 }}>
                            {new Date(event.startDate).toLocaleDateString('fr-FR', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                            })}
                        </p>
                    )}
                </div>
            </div>

            <div style={{
                flex: 1,
                overflow: "auto",
                padding: "32px",
                maxWidth: "1200px",
                width: "100%",
                margin: "0 auto"
            }}>
                {event.description && (
                    <div style={{ marginBottom: "24px" }}>
                        <h3 style={{ margin: "0 0 8px 0", fontSize: "14px", fontWeight: "bold", color: "#666" }}>
                            Description
                        </h3>
                        <p style={{ margin: 0, color: "#333", lineHeight: "1.5" }}>
                            {event.description}
                        </p>
                    </div>
                )}

                <div style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "16px",
                    marginBottom: "24px"
                }}>
                    <div style={{
                        padding: "16px",
                        background: "#f0f9f0",
                        borderRadius: "8px",
                        textAlign: "center"
                    }}>
                        <div style={{ fontSize: "32px", fontWeight: "bold", color: "#58A84C" }}>
                            {poiCount}
                        </div>
                        <div style={{ fontSize: "14px", color: "#666", marginTop: "4px" }}>
                            Point{poiCount > 1 ? 's' : ''} d'intérêt
                        </div>
                    </div>
                    <div style={{
                        padding: "16px",
                        background: "#f0f9f0",
                        borderRadius: "8px",
                        textAlign: "center"
                    }}>
                        <div style={{ fontSize: "32px", fontWeight: "bold", color: "#58A84C" }}>
                            {geometryCount}
                        </div>
                        <div style={{ fontSize: "14px", color: "#666", marginTop: "4px" }}>
                            Zone{geometryCount > 1 ? 's' : ''}
                        </div>
                    </div>
                </div>

                <div style={{
                    padding: "16px",
                    background: "#f8f9fa",
                    borderRadius: "8px",
                    fontSize: "14px",
                    color: "#666"
                }}>
                    💡 Astuce : Utilisez la recherche ou le bouton "+" pour ajouter des points d'intérêt à cet événement.
                </div>
            </div>


        </div>
    );
}
