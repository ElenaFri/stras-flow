import { Form, Link } from "react-router";

interface Event {
    id: number;
    name: string;
    date: string;
}

interface EventSelectorProps {
    events: Event[];
    selectedEventId: number | null;
    onEventChange: (eventId: number | null) => void;
}

export function EventSelector({ events, selectedEventId, onEventChange }: EventSelectorProps) {
    const selectedEvent = events.find(e => e.id === selectedEventId);

    return (
        <div style={{
            position: "absolute",
            top: "110px",
            left: "80px",
            zIndex: 2001,
            display: "flex",
            gap: "8px",
            alignItems: "center"
        }}>
            <div style={{
                background: "white",
                padding: "8px 12px",
                borderRadius: "4px",
                boxShadow: "0 2px 8px rgba(0, 0, 0, 0.2)",
                display: "flex",
                gap: "8px",
                alignItems: "center"
            }}>
                <select
                    id="event-select"
                    value={selectedEventId || ''}
                    onChange={(e) => {
                        const value = e.target.value;
                        onEventChange(value ? Number(value) : null);
                    }}
                    style={{
                        padding: "6px 12px",
                        border: "1px solid #ddd",
                        borderRadius: "4px",
                        background: "white",
                        cursor: "pointer",
                        fontSize: "14px",
                        width: "280px",
                        color: selectedEventId ? "#333" : "#999"
                    }}
                >
                    <option value="" style={{ color: "#999" }}>
                        Tous les projets
                    </option>
                    {events.map((event) => (
                        <option key={event.id} value={event.id} style={{ color: "#333" }}>
                            {event.name}
                        </option>
                    ))}
                </select>
                {selectedEventId && selectedEvent && (
                    <>
                        <Link
                            to={`/eventsDetails/${selectedEventId}`}
                            style={{
                                background: "#C997EA",
                                color: "white",
                                width: "32px",
                                height: "32px",
                                borderRadius: "4px",
                                fontSize: "18px",
                                boxShadow: "0 2px 8px rgba(0, 0, 0, 0.2)",
                                border: "3px solid white",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                cursor: "pointer",
                                padding: 0,
                                textDecoration: "none"
                            }}
                            title="Voir les détails du projet"
                        >
                            ℹ️
                        </Link>
                        <Form method="POST" action="/map">
                            <input type="hidden" name="intent" value="edit-project" />
                            <input type="hidden" name="projectId" value={selectedEventId} />
                            <button
                                type="submit"
                                style={{
                                    background: "#C997EA",
                                    color: "white",
                                    width: "32px",
                                    height: "32px",
                                    borderRadius: "4px",
                                    fontSize: "18px",
                                    boxShadow: "0 2px 8px rgba(0, 0, 0, 0.2)",
                                    border: "3px solid white",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    cursor: "pointer",
                                    padding: 0
                                }}
                                title="Modifier le projet"
                            >
                                ✏️
                            </button>
                        </Form>
                        <Form 
                            method="POST" 
                            action="/map"
                            onSubmit={(e) => {
                                if (!confirm(`Êtes-vous sûr de vouloir supprimer le projet "${selectedEvent.name}" ?`)) {
                                    e.preventDefault();
                                }
                            }}
                        >
                            <input type="hidden" name="intent" value="delete-project" />
                            <input type="hidden" name="projectId" value={selectedEventId} />
                            <button
                                type="submit"
                                style={{
                                    background: "#C997EA",
                                    color: "white",
                                    width: "32px",
                                    height: "32px",
                                    borderRadius: "4px",
                                    fontSize: "18px",
                                    boxShadow: "0 2px 8px rgba(0, 0, 0, 0.2)",
                                    border: "3px solid white",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    cursor: "pointer",
                                    padding: 0
                                }}
                                title="Supprimer le projet"
                            >
                                🗑️
                            </button>
                        </Form>
                    </>
                )}
                <a
                    href="/map/events/new?step=1"
                    style={{
                        background: "#C997EA",
                        color: "white",
                        width: "32px",
                        height: "32px",
                        borderRadius: "4px",
                        textDecoration: "none",
                        fontSize: "24px",
                        fontWeight: "bold",
                        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.2)",
                        border: "3px solid white",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer"
                    }}
                    title="Créer un nouveau projet"
                >
                    +
                </a>
            </div>
        </div>
    );
}
