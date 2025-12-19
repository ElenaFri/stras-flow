import { useState } from "react";
import { redirect, useRevalidator } from "react-router";
import type { Route } from "./+types/securityCalendar";
import { SideMenu } from "~/components/map/SideMenu";
import { API_BASE_URL } from "~/components/map/constants";
import { InterventionModal } from "~/components/intervention/InterventionModal";
import { EventSelector } from "~/components/intervention/EventSelector";
import { EventHeader } from "~/components/shared/EventHeader";

interface PointOfInterest {
    id: number;
    name: string;
    address?: string;
    lat: number;
    lon: number;
    comment?: string;
    photos?: any;
    expectedInstall?: string;
    expectedRemove?: string;
    geometryId: number;
    equipments?: Array<{
        id: number;
        elements: number;
        elementLength?: number | null;
        type: {
            id: number;
            name: string;
        };
    }>
}

interface Event {
    id: number;
    title?: string;
    startDate?: string;
    endDate?: string;
    geometries?: Array<{
        id: number;
        type: string;
        points: PointOfInterest[];
    }>;
}

export function meta() {
    return [
        { title: "Plannings - Stras' Flow" },
        { name: "description", content: "Plannings des interventions de sécurité" },
    ];
}

export async function loader() {
    const [eventsResponse, pointsResponse, equipmentsResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/events`),
        fetch(`${API_BASE_URL}/points`),
        fetch(`${API_BASE_URL}/equipments`)
    ]);
    
    if (!eventsResponse.ok || !pointsResponse.ok || !equipmentsResponse.ok) {
        throw new Error("Erreur lors du chargement des données");
    }
    
    const events: Event[] = await eventsResponse.json();
    const allPoints: PointOfInterest[] = await pointsResponse.json();
    const equipments = await equipmentsResponse.json();
    
    // Associer les équipements aux points
    allPoints.forEach(point => {
        point.equipments = equipments.filter((eq: any) => eq.poiId === point.id);
    });
    
    return { events, allPoints };
}

export async function clientLoader({ serverLoader }: { serverLoader: () => Promise<any> }) {
    if (typeof window !== 'undefined' && sessionStorage.getItem('authenticated') !== 'true') {
        throw redirect("/");
    }
    return serverLoader();
}

export default function SecurityCalendarPage({ loaderData }: Route.ComponentProps) {
    const { events, allPoints } = loaderData;
    const revalidator = useRevalidator();
    const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
    const [selectedPoint, setSelectedPoint] = useState<PointOfInterest | null>(null);
    const [showModal, setShowModal] = useState(false);
    const [expandedEquipments, setExpandedEquipments] = useState<Set<number>>(new Set());
    const [isMenuExpanded, setIsMenuExpanded] = useState(false);
    const [highlightedItem, setHighlightedItem] = useState<{ pointId: number; type: 'install' | 'remove' } | null>(null);

    // Récupérer l'événement sélectionné depuis sessionStorage
    const [selectedEventId, setSelectedEventId] = useState<number | null>(() => {
        if (typeof window !== 'undefined') {
            const stored = sessionStorage.getItem('selectedEventId');
            return stored ? parseInt(stored, 10) : null;
        }
        return null;
    });

    // Filtrer les points pour l'événement sélectionné
    const filteredPoints = selectedEventId 
        ? allPoints.filter(point => {
            const geometry = events.flatMap(evt => (evt.geometries || [])).find(g => g.id === point.geometryId);
            const event = events.find(evt => (evt.geometries || []).some(g => g.id === geometry?.id));
            return event?.id === selectedEventId;
          })
        : [];

    const VALIDATED_DATE = '1982-03-20';
    const now = new Date();
    const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    const oneDayFromNow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    // Filtrer et trier les points pour la pose (exclure les dates validées)
    const installPoints = allPoints
        .filter(p => p.expectedInstall && !p.expectedInstall.startsWith(VALIDATED_DATE))
        .sort((a, b) => new Date(a.expectedInstall!).getTime() - new Date(b.expectedInstall!).getTime());

    // Filtrer et trier les points pour la dépose (exclure les dates validées et événements passés sans dépose prévue)
    const removePoints = allPoints
        .filter(p => {
            if (!p.expectedRemove || p.expectedRemove.startsWith(VALIDATED_DATE)) return false;
            // Si l'événement est passé et la dépose est prévue, on le cache
            const eventPoint = events.flatMap(evt => 
                (evt.geometries || []).flatMap(g => g.points || [])
            ).find(pt => pt.id === p.id);
            if (eventPoint) {
                const geometry = events.flatMap(evt => (evt.geometries || [])).find(g => g.id === p.geometryId);
                const event = events.find(evt => (evt.geometries || []).some(g => g.id === geometry?.id));
                if (event && new Date(event.startDate || '') < now && p.expectedRemove) {
                    return false; // Cacher si événement passé et dépose prévue
                }
            }
            return true;
        })
        .sort((a, b) => new Date(a.expectedRemove!).getTime() - new Date(b.expectedRemove!).getTime());

    // Fonctions d'alerte pour les événements et points
    const getEventStatus = (event: Event) => {
        const eventPoints = getEventPoints(event);
        if (!event.startDate) return null;
        const eventDate = new Date(event.startDate || '');
        
        // Événement sans points = jaune atténué
        if (eventPoints.length === 0) {
            return { color: 'rgba(255, 215, 0, 0.4)', message: 'Aucun point d\'intérêt', needsButton: true };
        }
        
        // Vérifier si date de pose non prévue 3 jours avant l'événement
        const hasUnscheduledInstall = eventPoints.some(p => 
            !p.expectedInstall || p.expectedInstall.startsWith(VALIDATED_DATE)
        );
        if (hasUnscheduledInstall && eventDate <= threeDaysFromNow) {
            return { color: 'rgba(255, 0, 0, 0.3)', message: 'Date de pose toujours pas prévue', needsButton: false };
        }
        
        // Vérifier si date de dépose non prévue la veille de l'événement
        const hasUnscheduledRemove = eventPoints.some(p => 
            !p.expectedRemove || p.expectedRemove.startsWith(VALIDATED_DATE)
        );
        if (hasUnscheduledRemove && eventDate <= oneDayFromNow) {
            return { color: 'rgba(255, 0, 0, 0.3)', message: 'Date de dépose toujours pas prévue', needsButton: false };
        }
        
        return null;
    };

    const isDateOverdue = (dateStr: string) => {
        if (dateStr.startsWith(VALIDATED_DATE)) return false;
        return new Date(dateStr) < now;
    };

    const getPointStatus = (point: PointOfInterest) => {
        const geometry = events.flatMap(evt => (evt.geometries || [])).find(g => g.id === point.geometryId);
        const event = events.find(evt => (evt.geometries || []).some(g => g.id === geometry?.id));
        if (!event || !event.startDate) return null;
        
        const eventDate = new Date(event.startDate || '');
        
        // Date de pose non prévue 3 jours avant
        if ((!point.expectedInstall || point.expectedInstall.startsWith(VALIDATED_DATE)) && eventDate <= threeDaysFromNow) {
            return { color: 'rgba(255, 0, 0, 0.7)', message: 'Date de pose toujours pas prévue' };
        }
        
        // Date de dépose non prévue la veille
        if ((!point.expectedRemove || point.expectedRemove.startsWith(VALIDATED_DATE)) && eventDate <= oneDayFromNow) {
            return { color: 'rgba(255, 0, 0, 0.7)', message: 'Date de dépose toujours pas prévue' };
        }
        
        return null;
    };

    const formatDateTime = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const getDaysUntil = (dateStr: string | undefined) => {
        if (!dateStr) return 'date non définie';
        const date = new Date(dateStr);
        const now = new Date();
        const diffTime = date.getTime() - now.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays < 0) return `il y a ${Math.abs(diffDays)} jour${Math.abs(diffDays) > 1 ? 's' : ''}`;
        if (diffDays === 0) return "aujourd'hui";
        return `dans ${diffDays} jour${diffDays > 1 ? 's' : ''}`;
    };

    const handleUpdateDates = async (pointId: number, expectedInstall?: string, expectedRemove?: string) => {
        try {
            const response = await fetch(`${API_BASE_URL}/points/${pointId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ expectedInstall, expectedRemove })
            });

            if (response.ok) {
                window.location.reload();
            } else {
                alert("Erreur lors de la mise à jour");
            }
        } catch (error) {
            console.error('Erreur:', error);
            alert("Erreur lors de la mise à jour");
        }
    };

    const handleValidateInstall = async (pointId: number) => {
        try {
            const response = await fetch(`${API_BASE_URL}/points/${pointId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ expectedInstall: '1982-03-20T00:00:00.000Z' })
            });

            if (response.ok) {
                revalidator.revalidate();
            } else {
                alert("Erreur lors de la validation");
            }
        } catch (error) {
            console.error('Erreur:', error);
            alert("Erreur lors de la validation");
        }
    };

    const handleValidateRemove = async (pointId: number) => {
        try {
            const response = await fetch(`${API_BASE_URL}/points/${pointId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ expectedRemove: '1982-03-20T00:00:00.000Z' })
            });

            if (response.ok) {
                revalidator.revalidate();
            } else {
                alert("Erreur lors de la validation");
            }
        } catch (error) {
            console.error('Erreur:', error);
            alert("Erreur lors de la validation");
        }
    };

    // Obtenir tous les points d'un événement
    const getEventPoints = (event: Event): PointOfInterest[] => {
        if (!event.geometries) return [];
        const geometryIds = event.geometries.map(g => g.id);
        return allPoints.filter(p => geometryIds.includes(p.geometryId));
    };

    return (
        <>
            <EventHeader color="violet" isMenuExpanded={isMenuExpanded} offsetFromMenu={20} />
            <SideMenu onExpandedChange={setIsMenuExpanded} />
            <div style={{
                minHeight: "100vh",
                backgroundColor: "rgba(88, 168, 76, 0.85)",
                padding: "2rem",
                paddingLeft: isMenuExpanded ? "260px" : "20px",
                paddingTop: "100px",
                transition: "padding-left 0.3s ease"
            }}>
                <div style={{
                    maxWidth: "1600px",
                    margin: "0 auto"
                }}>
                    <h1 style={{
                        fontSize: "2rem",
                        fontWeight: "bold",
                        marginBottom: "2rem",
                        color: "#000"
                    }}>
                        Plannings
                    </h1>

                    {/* Grille trois colonnes : Sélecteur | Poses | Déposes */}
                    <div style={{
                        display: "grid",
                        gridTemplateColumns: "400px 1fr 1fr",
                        gap: "3rem"
                    }}>
                        {/* Colonne Sélecteur d'événement */}
                        <EventSelector
                            events={events}
                            selectedEvent={selectedEvent}
                            onSelectEvent={setSelectedEvent}
                            onSelectPoint={(point) => {
                                setSelectedPoint(point);
                                setShowModal(true);
                            }}
                            getDaysUntil={getDaysUntil}
                            getEventPoints={getEventPoints}
                            getEventStatus={getEventStatus}
                            filteredPoints={selectedEventId ? filteredPoints : undefined}
                        />

                        {/* Colonne Poses */}
                        <div>
                            <div style={{
                                backgroundColor: "white",
                                borderRadius: "8px",
                                overflow: "hidden"
                            }}>
                                <div style={{
                                    backgroundColor: "#C997EA",
                                    padding: "1rem",
                                    borderBottom: "1px solid #ddd"
                                }}>
                                    <h2 style={{ margin: 0, color: "#000", fontSize: "1.25rem", fontWeight: "600" }}>
                                        Poses prévues
                                    </h2>
                                </div>
                                <div style={{ padding: "1rem" }}>
                                    {installPoints.length === 0 ? (
                                        <div style={{ padding: "2rem", textAlign: "center", color: "#666" }}>
                                            Aucune pose prévue
                                        </div>
                                    ) : (
                                        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                                            {installPoints.map(point => {
                                                const isExpanded = expandedEquipments.has(point.id);
                                                const equipmentCount = point.equipments?.length || 0;
                                                return (
                                                    <div
                                                        key={point.id}
                                                        style={{
                                                            border: highlightedItem?.pointId === point.id && highlightedItem?.type === 'install' 
                                                                ? "2px solid #4CAF50" 
                                                                : "1px solid #e0e0e0",
                                                            borderRadius: "4px",
                                                            overflow: "hidden",
                                                            backgroundColor: highlightedItem?.pointId === point.id && highlightedItem?.type === 'install' 
                                                                ? "#f1f8f4" 
                                                                : "white"
                                                        }}
                                                    >
                                                        <div
                                                            style={{
                                                                padding: "1rem",
                                                                display: "flex",
                                                                gap: "1rem",
                                                                alignItems: "flex-start"
                                                            }}
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                onChange={(e) => {
                                                                    e.stopPropagation();
                                                                    if (e.target.checked) {
                                                                        setHighlightedItem({ pointId: point.id, type: 'install' });
                                                                        handleValidateInstall(point.id);
                                                                    }
                                                                }}
                                                                onClick={() => setHighlightedItem({ pointId: point.id, type: 'install' })}
                                                                style={{
                                                                    width: "20px",
                                                                    height: "20px",
                                                                    cursor: "pointer",
                                                                    marginTop: "0.25rem",
                                                                    flexShrink: 0
                                                                }}
                                                            />
                                                            <div
                                                                style={{
                                                                    flex: 1,
                                                                    cursor: "pointer"
                                                                }}
                                                                onClick={() => {
                                                                    setSelectedPoint(point);
                                                                    setShowModal(true);
                                                                }}
                                                            >
                                                            <div style={{ 
                                                                fontWeight: 600, 
                                                                color: getPointStatus(point)?.color || "#000", 
                                                                marginBottom: "0.25rem", 
                                                                fontSize: "1rem" 
                                                            }}
                                                            title={getPointStatus(point)?.message || ''}>
                                                                {point.name}
                                                            </div>
                                                            <div style={{ fontSize: "0.85rem", color: "#666", marginBottom: "0.5rem" }}>
                                                                {point.address || "Adresse non renseignée"}
                                                            </div>
                                                            <div style={{ 
                                                                fontSize: "0.85rem", 
                                                                color: isDateOverdue(point.expectedInstall!) ? "rgba(255, 0, 0, 0.8)" : "#8A33A6", 
                                                                fontWeight: 500 
                                                            }}>
                                                                {formatDateTime(point.expectedInstall!)}
                                                            </div>
                                                            </div>
                                                        </div>
                                                        {equipmentCount > 0 && (
                                                            <>
                                                                <div
                                                                    style={{
                                                                        padding: "0.5rem 1rem",
                                                                        backgroundColor: "#f9f9f9",
                                                                        borderTop: "1px solid #e0e0e0",
                                                                        cursor: "pointer",
                                                                        fontSize: "0.85rem",
                                                                        color: "#000",
                                                                        display: "flex",
                                                                        justifyContent: "space-between",
                                                                        alignItems: "center"
                                                                    }}
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setExpandedEquipments(prev => {
                                                                            const newSet = new Set(prev);
                                                                            if (newSet.has(point.id)) {
                                                                                newSet.delete(point.id);
                                                                            } else {
                                                                                newSet.add(point.id);
                                                                            }
                                                                            return newSet;
                                                                        });
                                                                    }}
                                                                >
                                                                    <span>{equipmentCount} équipement{equipmentCount > 1 ? 's' : ''}</span>
                                                                    <span>{isExpanded ? '▼' : '▶'}</span>
                                                                </div>
                                                                {isExpanded && (
                                                                    <div style={{ padding: "0.5rem 1rem", backgroundColor: "#ffffff", borderTop: "1px solid #e0e0e0" }}>
                                                                        {point.equipments?.map(eq => (
                                                                            <div key={eq.id} style={{ fontSize: "0.8rem", color: "#555", padding: "0.25rem 0" }}>
                                                                                • {eq.type.name} × {eq.elements}{eq.elementLength ? ` (${eq.elementLength}m)` : ''}
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                            </>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Colonne Déposes */}
                        <div>
                            <div style={{
                                backgroundColor: "white",
                                borderRadius: "8px",
                                overflow: "hidden"
                            }}>
                                <div style={{
                                    backgroundColor: "#C997EA",
                                    padding: "1rem",
                                    borderBottom: "1px solid #ddd"
                                }}>
                                    <h2 style={{ margin: 0, color: "#000", fontSize: "1.25rem", fontWeight: "600" }}>
                                        Déposes prévues
                                    </h2>
                                </div>
                                <div style={{ padding: "1rem" }}>
                                    {removePoints.length === 0 ? (
                                        <div style={{ padding: "2rem", textAlign: "center", color: "#666" }}>
                                            Aucune dépose prévue
                                        </div>
                                    ) : (
                                        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                                            {removePoints.map(point => {
                                                const isExpanded = expandedEquipments.has(`remove-${point.id}` as any);
                                                const equipmentCount = point.equipments?.length || 0;
                                                return (
                                                    <div
                                                        key={point.id}
                                                        style={{
                                                            border: highlightedItem?.pointId === point.id && highlightedItem?.type === 'remove' 
                                                                ? "2px solid #4CAF50" 
                                                                : "1px solid #e0e0e0",
                                                            borderRadius: "4px",
                                                            overflow: "hidden",
                                                            backgroundColor: highlightedItem?.pointId === point.id && highlightedItem?.type === 'remove' 
                                                                ? "#f1f8f4" 
                                                                : "white"
                                                        }}
                                                    >
                                                        <div
                                                            style={{
                                                                padding: "1rem",
                                                                display: "flex",
                                                                gap: "1rem",
                                                                alignItems: "flex-start"
                                                            }}
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                onChange={(e) => {
                                                                    e.stopPropagation();
                                                                    if (e.target.checked) {
                                                                        setHighlightedItem({ pointId: point.id, type: 'remove' });
                                                                        handleValidateRemove(point.id);
                                                                    }
                                                                }}
                                                                onClick={() => setHighlightedItem({ pointId: point.id, type: 'remove' })}
                                                                style={{
                                                                    width: "20px",
                                                                    height: "20px",
                                                                    cursor: "pointer",
                                                                    marginTop: "0.25rem",
                                                                    flexShrink: 0
                                                                }}
                                                            />
                                                            <div
                                                                style={{
                                                                    flex: 1,
                                                                    cursor: "pointer"
                                                                }}
                                                                onClick={() => {
                                                                    setSelectedPoint(point);
                                                                    setShowModal(true);
                                                                }}
                                                            >
                                                            <div style={{ 
                                                                fontWeight: 600, 
                                                                color: getPointStatus(point)?.color || "#000", 
                                                                marginBottom: "0.25rem", 
                                                                fontSize: "1rem" 
                                                            }}
                                                            title={getPointStatus(point)?.message || ''}>
                                                                {point.name}
                                                            </div>
                                                            <div style={{ fontSize: "0.85rem", color: "#666", marginBottom: "0.5rem" }}>
                                                                {point.address || "Adresse non renseignée"}
                                                            </div>
                                                            <div style={{ 
                                                                fontSize: "0.85rem", 
                                                                color: isDateOverdue(point.expectedRemove!) ? "rgba(255, 0, 0, 0.8)" : "#000", 
                                                                fontWeight: 500 
                                                            }}>
                                                                {formatDateTime(point.expectedRemove!)}
                                                            </div>
                                                            </div>
                                                        </div>
                                                        {equipmentCount > 0 && (
                                                            <>
                                                                <div
                                                                    style={{
                                                                        padding: "0.5rem 1rem",
                                                                        backgroundColor: "#f9f9f9",
                                                                        borderTop: "1px solid #e0e0e0",
                                                                        cursor: "pointer",
                                                                        fontSize: "0.85rem",
                                                                        color: "#000",
                                                                        display: "flex",
                                                                        justifyContent: "space-between",
                                                                        alignItems: "center"
                                                                    }}
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setExpandedEquipments(prev => {
                                                                            const newSet = new Set(prev);
                                                                            const key = `remove-${point.id}` as any;
                                                                            if (newSet.has(key)) {
                                                                                newSet.delete(key);
                                                                            } else {
                                                                                newSet.add(key);
                                                                            }
                                                                            return newSet;
                                                                        });
                                                                    }}
                                                                >
                                                                    <span>{equipmentCount} équipement{equipmentCount > 1 ? 's' : ''}</span>
                                                                    <span>{isExpanded ? '▼' : '▶'}</span>
                                                                </div>
                                                                {isExpanded && (
                                                                    <div style={{ padding: "0.5rem 1rem", backgroundColor: "#ffffff", borderTop: "1px solid #e0e0e0" }}>
                                                                        {point.equipments?.map(eq => (
                                                                            <div key={eq.id} style={{ fontSize: "0.8rem", color: "#555", padding: "0.25rem 0" }}>
                                                                                • {eq.type.name} × {eq.elements}{eq.elementLength ? ` (${eq.elementLength}m)` : ''}
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                            </>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {showModal && selectedPoint && (
                <InterventionModal
                    point={selectedPoint}
                    onClose={() => {
                        setShowModal(false);
                        setSelectedPoint(null);
                    }}
                    onSave={handleUpdateDates}
                />
            )}
        </>
    );
}
