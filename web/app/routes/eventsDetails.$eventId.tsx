import { useLoaderData, redirect, Link } from "react-router";
import { useState } from "react";
import type { Route } from "./+types/eventsDetails.$eventId";
import { API_BASE_URL } from "~/components/map/constants";
import { SideMenu } from "~/components/map/SideMenu";
import { Timeline } from "~/components/Timeline";

interface User {
    id: number;
    firstName: string;
    lastName: string;
    phone?: string;
}

interface Team {
    id: number;
    number: number;
    name: string;
    users: User[];
    event?: {
        id: number;
        title: string;
        startDate: string;
    };
    eventId?: number;
}

interface POI {
    id: number;
    name: string;
    lat: number;
    lon: number;
    address?: string;
    comment?: string;
}

interface Equipment {
    id: number;
    elements: number;
    elementLength?: number | null;
    type: {
        id: number;
        name: string;
    };
}

interface Event {
    id: number;
    title: string;
    startDate: string;
    endDate: string;
    teams: Team[];
    geometries: Array<{
        id: number;
        points: POI[];
    }>;
}

export function meta({ data }: Route.MetaArgs) {
    const event = data?.event;
    return [
        { title: event ? `${event.title} - Stras' Flow` : "Événement - Stras' Flow" },
        { name: "description", content: "Détails de l'événement" },
    ];
}

export async function loader({ params }: Route.LoaderArgs) {
    const { eventId } = params;
    
    const [eventResponse, equipmentsResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/events/${eventId}`),
        fetch(`${API_BASE_URL}/equipments`)
    ]);
    
    if (!eventResponse.ok) {
        throw new Error("Événement non trouvé");
    }
    
    const event: Event = await eventResponse.json();
    const allEquipments = equipmentsResponse.ok ? await equipmentsResponse.json() : [];
    
    // S'assurer que event.teams existe
    if (!event.teams) {
        event.teams = [];
    }
    
    // Extraire tous les POIs de l'événement
    const pois = event.geometries?.flatMap(geom => geom.points || []) || [];
    const poiIds = new Set(pois.map(p => p.id));
    
    // Filtrer les équipements par POI
    const equipments = allEquipments.filter((eq: any) => poiIds.has(eq.poiId));
    
    return { event, pois, equipments };
}

export async function clientLoader({ serverLoader }: { serverLoader: () => Promise<any> }) {
    if (typeof window !== 'undefined' && sessionStorage.getItem('authenticated') !== 'true') {
        throw redirect("/");
    }
    return serverLoader();
}

export default function EventDetailsPage({ loaderData }: Route.ComponentProps) {
    const [isMenuExpanded, setIsMenuExpanded] = useState(false);
    const { event, pois, equipments } = loaderData;
    
    // Grouper les équipements par POI
    const equipmentsByPoi = (equipments || []).reduce((acc: any, eq: any) => {
        if (!acc[eq.poiId]) acc[eq.poiId] = [];
        acc[eq.poiId].push(eq);
        return acc;
    }, {});
    
    return (
        <>
            <SideMenu onExpandedChange={setIsMenuExpanded} />
            <div style={{
                minHeight: "100vh",
                backgroundColor: "rgba(88, 168, 76, 0.85)",
                padding: "2rem",
                paddingLeft: isMenuExpanded ? "260px" : "20px",
                transition: "padding-left 0.3s ease"
            }}>
                <div style={{
                    maxWidth: "1200px",
                    margin: "0 auto"
                }}>
                    {/* En-tête avec bouton retour */}
                    <div style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "2rem"
                    }}>
                        <h1 style={{
                            fontSize: "2rem",
                            fontWeight: "bold",
                            color: "#000"
                        }}>
                            {event.title}
                        </h1>
                        <Link
                            to={`/map?eventId=${event.id}`}
                            style={{
                                backgroundColor: "#8A33A6",
                                color: "#fff",
                                padding: "0.75rem 1.5rem",
                                borderRadius: "4px",
                                textDecoration: "none",
                                fontWeight: "500"
                            }}
                        >
                            Retour à la carte
                        </Link>
                    </div>
                    
                    {/* Date de l'événement */}
                    <div style={{
                        backgroundColor: "white",
                        padding: "1rem",
                        borderRadius: "8px",
                        marginBottom: "1.5rem",
                        boxShadow: "0 2px 4px rgba(0,0,0,0.1)"
                    }}>
                        <span style={{ fontWeight: "600", color: "#8A33A6" }}>Date : </span>
                        <span style={{ color: "#000" }}>
                            {new Date(event.startDate).toLocaleDateString("fr-FR", {
                                weekday: "long",
                                year: "numeric",
                                month: "long",
                                day: "numeric"
                            })}
                        </span>
                    </div>
                    
                    {/* Équipes */}
                    {event.teams && event.teams.length > 0 && (
                        <div style={{
                            backgroundColor: "white",
                            padding: "1.5rem",
                            borderRadius: "8px",
                            marginBottom: "1.5rem",
                            boxShadow: "0 2px 4px rgba(0,0,0,0.1)"
                        }}>
                            <h2 style={{
                                fontSize: "1.3rem",
                                fontWeight: "600",
                                marginBottom: "1rem",
                                color: "#8A33A6"
                            }}>
                                Équipes assignées
                            </h2>
                            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                                {event.teams.map(team => (
                                    <div key={team.id} style={{
                                        padding: "1rem",
                                        backgroundColor: "#f9f9f9",
                                        borderRadius: "4px",
                                        border: "1px solid #e0e0e0"
                                    }}>
                                        <div style={{
                                            fontWeight: "600",
                                            fontSize: "1.1rem",
                                            marginBottom: "0.5rem",
                                            color: "#000"
                                        }}>
                                            Équipe {team.number} - {team.name}
                                        </div>
                                        <div style={{
                                            fontSize: "0.9rem",
                                            color: "#666"
                                        }}>
                                            {team.users && team.users.length > 0 ? (
                                                <>
                                                    {team.users.length} agent{team.users.length > 1 ? "s" : ""} : {" "}
                                                    {team.users.map(u => `${u.firstName} ${u.lastName}`).join(", ")}
                                                </>
                                            ) : (
                                                "Aucun membre assigné"
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    
                    {/* Points d'intérêt et équipements */}
                    {pois && pois.length > 0 && (
                        <div style={{
                            backgroundColor: "white",
                            padding: "1.5rem",
                            borderRadius: "8px",
                            boxShadow: "0 2px 4px rgba(0,0,0,0.1)"
                        }}>
                            <h2 style={{
                                fontSize: "1.3rem",
                                fontWeight: "600",
                                marginBottom: "1rem",
                                color: "#8A33A6"
                            }}>
                                Points d'intérêt ({pois.length})
                            </h2>
                            <div style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
                                gap: "1rem"
                            }}>
                                {pois.map(poi => (
                                    <div key={poi.id} style={{
                                        padding: "1rem",
                                        backgroundColor: "#f9f9f9",
                                        borderRadius: "4px",
                                        border: "1px solid #e0e0e0"
                                    }}>
                                        <div style={{
                                            fontWeight: "600",
                                            marginBottom: "0.5rem",
                                            color: "#000"
                                        }}>
                                            {poi.name}
                                        </div>
                                        {poi.address && (
                                            <div style={{
                                                fontSize: "0.85rem",
                                                color: "#666",
                                                marginBottom: "0.25rem"
                                            }}>
                                                📍 {poi.address}
                                            </div>
                                        )}
                                        {poi.comment && (
                                            <div style={{
                                                fontSize: "0.85rem",
                                                color: "#666",
                                                marginBottom: "0.5rem",
                                                fontStyle: "italic"
                                            }}>
                                                {poi.comment}
                                            </div>
                                        )}
                                        
                                        {/* Équipements du POI */}
                                        {equipmentsByPoi[poi.id] && equipmentsByPoi[poi.id].length > 0 && (
                                            <div style={{
                                                marginTop: "0.75rem",
                                                paddingTop: "0.75rem",
                                                borderTop: "1px solid #e0e0e0"
                                            }}>
                                                <div style={{
                                                    fontSize: "0.85rem",
                                                    fontWeight: "600",
                                                    color: "#8A33A6",
                                                    marginBottom: "0.5rem"
                                                }}>
                                                    Équipements :
                                                </div>
                                                {equipmentsByPoi[poi.id].map((eq: any) => (
                                                    <div key={eq.id} style={{
                                                        fontSize: "0.85rem",
                                                        color: "#000",
                                                        marginLeft: "0.5rem"
                                                    }}>
                                                        • {eq.type.name} : {eq.elements}{eq.elementLength ? ` (${eq.elementLength}m/élément)` : ''}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    
                    {pois.length === 0 && (
                        <div style={{
                            backgroundColor: "white",
                            padding: "2rem",
                            borderRadius: "8px",
                            textAlign: "center",
                            color: "#666",
                            boxShadow: "0 2px 4px rgba(0,0,0,0.1)"
                        }}>
                            Aucun point d'intérêt défini pour cet événement
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
