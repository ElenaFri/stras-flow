import { useState } from "react";

interface PointOfInterest {
    id: number;
    name: string;
    address?: string;
    lat: number;
    lon: number;
    comment?: string;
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
    }>;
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

interface EventSelectorProps {
    events: Event[];
    selectedEvent: Event | null;
    onSelectEvent: (event: Event | null) => void;
    onSelectPoint: (point: PointOfInterest) => void;
    getDaysUntil: (dateStr: string) => string;
    getEventPoints?: (event: Event) => PointOfInterest[];
    getEventStatus?: (event: Event) => { color: string; message: string; needsButton?: boolean } | null;
    filteredPoints?: PointOfInterest[];
}

export function EventSelector({
    events,
    selectedEvent,
    onSelectEvent,
    onSelectPoint,
    getDaysUntil,
    getEventPoints,
    getEventStatus,
    filteredPoints
}: EventSelectorProps) {
    const formatDate = (dateStr: string | undefined) => {
        if (!dateStr) return 'Date non définie';
        const date = new Date(dateStr);
        return date.toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };
    
    // Si filteredPoints est fourni, l'utiliser. Sinon utiliser getEventPoints
    const getPoints = (event: Event) => {
        if (filteredPoints) return filteredPoints;
        if (getEventPoints) return getEventPoints(event);
        return [];
    };

    return (
        <div style={{
            backgroundColor: "white",
            borderRadius: "8px",
            overflow: "hidden",
            maxHeight: "calc(100vh - 200px)",
            display: "flex",
            flexDirection: "column"
        }}>
            {/* Header */}
            <div style={{
                backgroundColor: "#C997EA",
                padding: "1rem",
                borderBottom: "1px solid #ddd"
            }}>
                <h2 style={{ margin: 0, color: "#000", fontSize: "1.25rem", fontWeight: "600" }}>
                    {filteredPoints ? "Points à sécuriser" : "Événements"}
                </h2>
            </div>

            {/* Liste des événements OU points filtrés */}
            <div style={{ overflowY: "auto", flex: 1 }}>
                {filteredPoints ? (
                    /* Affichage direct des points de l'événement sélectionné */
                    filteredPoints.length === 0 ? (
                        <div style={{ padding: "2rem", textAlign: "center", color: "#666" }}>
                            Aucun point d'intérêt pour cet événement
                        </div>
                    ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", padding: "1rem" }}>
                            {filteredPoints.map(point => (
                                <div
                                    key={point.id}
                                    style={{
                                        padding: "0.75rem",
                                        backgroundColor: "white",
                                        borderRadius: "4px",
                                        border: "1px solid #e0e0e0",
                                        transition: "all 0.2s",
                                        position: "relative"
                                    }}
                                >
                                    <div 
                                        style={{ cursor: "pointer" }}
                                        onClick={() => onSelectPoint(point)}
                                    >
                                        <div style={{ fontWeight: 600, color: "#000", fontSize: "0.95rem", marginBottom: "0.5rem" }}>
                                            {point.name}
                                        </div>
                                        <div style={{ fontSize: "0.85rem", color: "#666", marginBottom: "0.5rem" }}>
                                            {point.address || "Adresse non renseignée"}
                                        </div>
                                    </div>
                                    {point.equipments && point.equipments.length > 0 && (
                                        <div style={{ fontSize: "0.8rem", color: "#555", marginTop: "0.5rem", paddingTop: "0.5rem", borderTop: "1px solid #eee" }}>
                                            <strong>Équipements :</strong>
                                            <ul style={{ margin: "0.25rem 0 0 0", paddingLeft: "1.5rem" }}>
                                                {point.equipments.map(eq => (
                                                    <li key={eq.id} style={{ marginBottom: "0.25rem" }}>
                                                        {eq.type.name} : {eq.elements}{eq.elementLength ? ` (${eq.elementLength}m/élément)` : ''}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                    {point.expectedInstall && point.expectedRemove && (
                                        <div style={{ fontSize: "0.75rem", color: "#8A33A6", marginTop: "0.5rem" }}>
                                            📅 Mise en place et retrait prévus
                                        </div>
                                    )}
                                    {point.expectedInstall && !point.expectedRemove && (
                                        <div style={{ fontSize: "0.75rem", color: "#8A33A6", marginTop: "0.5rem" }}>
                                            📅 Mise en place prévue
                                        </div>
                                    )}
                                    {!point.expectedInstall && point.expectedRemove && (
                                        <div style={{ fontSize: "0.75rem", color: "#d32f2f", marginTop: "0.5rem" }}>
                                            📅 Retrait prévu
                                        </div>
                                    )}
                                    <a
                                        href={`/map?lat=${point.lat}&lon=${point.lon}&zoom=18`}
                                        style={{
                                            display: "inline-block",
                                            marginTop: "0.75rem",
                                            padding: "0.5rem 1rem",
                                            backgroundColor: "#8A33A6",
                                            color: "white",
                                            borderRadius: "4px",
                                            fontSize: "0.85rem",
                                            fontWeight: 500,
                                            textDecoration: "none",
                                            textAlign: "center",
                                            transition: "background-color 0.2s"
                                        }}
                                        onClick={(e) => e.stopPropagation()}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.backgroundColor = "#6B1E7A";
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.backgroundColor = "#8A33A6";
                                        }}
                                    >
                                        🗺️ Voir sur la carte
                                    </a>
                                </div>
                            ))}
                        </div>
                    )
                ) : (
                    /* Affichage normal des événements avec leurs points dépliables */
                    events.length === 0 ? (
                    <div style={{ padding: "2rem", textAlign: "center", color: "#666" }}>
                        Aucun événement
                    </div>
                ) : (
                    <div style={{ display: "flex", flexDirection: "column" }}>
                        {events.map(event => {
                            const isSelected = selectedEvent?.id === event.id;
                            const eventPoints = getPoints(event);

                            return (
                                <div key={event.id} style={{ borderBottom: "1px solid #e0e0e0" }}>
                                    {/* Header de l'événement */}
                                    <div
                                        style={{
                                            padding: "1rem",
                                            cursor: "pointer",
                                            backgroundColor: (() => {
                                                const status = getEventStatus?.(event);
                                                if (status) return status.color;
                                                return isSelected ? "#f5f5f5" : "transparent";
                                            })(),
                                            transition: "background-color 0.2s",
                                            position: "relative"
                                        }}
                                        onClick={() => onSelectEvent(isSelected ? null : event)}
                                        onMouseEnter={(e) => {
                                            const status = getEventStatus?.(event);
                                            if (!status && !isSelected) {
                                                e.currentTarget.style.backgroundColor = "#fafafa";
                                            }
                                        }}
                                        onMouseLeave={(e) => {
                                            const status = getEventStatus?.(event);
                                            if (!status && !isSelected) {
                                                e.currentTarget.style.backgroundColor = "transparent";
                                            }
                                        }}
                                        title={getEventStatus?.(event)?.message || ''}
                                    >
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                            <div style={{ fontWeight: 600, color: "#000" }}>
                                                {event.title}
                                            </div>
                                            <div style={{ fontSize: "1.2rem", color: "#000" }}>
                                                {isSelected ? "▼" : "▶"}
                                            </div>
                                        </div>
                                        <div style={{ fontSize: "0.85rem", color: "#666", marginTop: "0.25rem" }}>
                                            {formatDate(event.startDate)} {event.startDate && <span style={{ fontStyle: "italic" }}>({getDaysUntil(event.startDate)})</span>}
                                        </div>
                                        {getEventStatus?.(event)?.needsButton && (
                                            <a 
                                                href={`/map?eventId=${event.id}`}
                                                style={{
                                                    display: "inline-block",
                                                    marginTop: "0.5rem",
                                                    padding: "0.4rem 0.8rem",
                                                    backgroundColor: "#8A33A6",
                                                    color: "white",
                                                    borderRadius: "4px",
                                                    textDecoration: "none",
                                                    fontSize: "0.85rem",
                                                    fontWeight: 500
                                                }}
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                Ouvrir sur la carte
                                            </a>
                                        )}
                                    </div>

                                    {/* Points d'intérêt déroulés */}
                                    {isSelected && (
                                        <div style={{ backgroundColor: "#f9f9f9", padding: "0.5rem 1rem 1rem 1rem" }}>
                                            {eventPoints.length === 0 ? (
                                                <div style={{ padding: "1rem", textAlign: "center", color: "#999", fontSize: "0.9rem" }}>
                                                    Aucun point d'intérêt
                                                </div>
                                            ) : (
                                                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                                                    {eventPoints.map(point => (
                                                        <div
                                                            key={point.id}
                                                            style={{
                                                                padding: "0.75rem",
                                                                backgroundColor: "white",
                                                                borderRadius: "4px",
                                                                border: "1px solid #e0e0e0",
                                                                cursor: "pointer",
                                                                transition: "all 0.2s"
                                                            }}
                                                            onClick={() => onSelectPoint(point)}
                                                            onMouseEnter={(e) => {
                                                                e.currentTarget.style.backgroundColor = "#fff8e1";
                                                                e.currentTarget.style.borderColor = "#D8B51E";
                                                            }}
                                                            onMouseLeave={(e) => {
                                                                e.currentTarget.style.backgroundColor = "white";
                                                                e.currentTarget.style.borderColor = "#e0e0e0";
                                                            }}
                                                        >
                                                            <div style={{ fontWeight: 600, color: "#000", fontSize: "0.9rem", marginBottom: "0.25rem" }}>
                                                                {point.name}
                                                            </div>
                                                            <div style={{ fontSize: "0.8rem", color: "#666", marginBottom: "0.25rem" }}>
                                                                {point.address || "Adresse non renseignée"}
                                                            </div>
                                                            {point.expectedInstall && (
                                                                <div style={{ fontSize: "0.75rem", color: "#8A33A6", marginTop: "0.25rem" }}>
                                                                    À mettre en place
                                                                </div>
                                                            )}
                                                            {point.expectedRemove && (
                                                                <div style={{ fontSize: "0.75rem", color: "#d32f2f", marginTop: "0.25rem" }}>
                                                                    À retirer
                                                                </div>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )
                )}
            </div>
        </div>
    );
}
