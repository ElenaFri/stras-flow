import { useNavigate, useSearchParams } from "react-router";
import { useState, useMemo, useEffect, useRef } from "react";

interface DeadlinesPanelProps {
    events: any[];
}

export function DeadlinesPanel({ events }: DeadlinesPanelProps) {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const [showModal, setShowModal] = useState(false);
    const [selectedDayEvents, setSelectedDayEvents] = useState<any[]>([]);
    const previousEventId = useRef<string | null>(null);
    
    const today = new Date();
    
    // Dériver l'événement sélectionné depuis les searchParams
    const eventId = searchParams.get("eventId");
    const selectedEvent = eventId ? events.find(e => e.id.toString() === eventId) : null;
    
    // Quand l'événement change, supprimer les paramètres de calendrier pour afficher le mois de l'événement
    useEffect(() => {
        if (eventId !== previousEventId.current) {
            previousEventId.current = eventId;
            if (eventId) {
                const params = new URLSearchParams(searchParams);
                params.delete("calendarYear");
                params.delete("calendarMonth");
                setSearchParams(params, { replace: true });
            }
        }
    }, [eventId]);
    
    // Dériver le mois/année depuis les searchParams ou depuis l'événement sélectionné
    const currentYear = useMemo(() => {
        const yearParam = searchParams.get("calendarYear");
        if (yearParam) return parseInt(yearParam);
        if (selectedEvent?.startDate) return new Date(selectedEvent.startDate).getFullYear();
        return today.getFullYear();
    }, [searchParams.get("calendarYear"), eventId, selectedEvent?.startDate]);
    
    const currentMonth = useMemo(() => {
        const monthParam = searchParams.get("calendarMonth");
        if (monthParam) return parseInt(monthParam);
        if (selectedEvent?.startDate) return new Date(selectedEvent.startDate).getMonth();
        return today.getMonth();
    }, [searchParams.get("calendarMonth"), eventId, selectedEvent?.startDate]);

    // Créer un map des événements par jour (date de fin)
    const eventsByDay = new Map<string, any[]>();
    events.forEach(event => {
        if (event.endDate) {
            const endDate = new Date(event.endDate);
            const dateKey = `${endDate.getFullYear()}-${String(endDate.getMonth()).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')}`;
            if (!eventsByDay.has(dateKey)) {
                eventsByDay.set(dateKey, []);
            }
            eventsByDay.get(dateKey)!.push(event);
        }
    });

    const handleDayClick = (day: number) => {
        const dateKey = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayEvents = eventsByDay.get(dateKey) || [];

        if (dayEvents.length === 0) {
            return; // Pas d'événement ce jour
        } else if (dayEvents.length === 1) {
            // Un seul événement : sélectionner directement
            const params = new URLSearchParams(searchParams);
            params.set("eventId", dayEvents[0].id.toString());
            setSearchParams(params);
        } else {
            // Plusieurs événements : afficher le modal
            setSelectedDayEvents(dayEvents);
            setShowModal(true);
        }
    };

    const selectEvent = (eventId: number) => {
        const params = new URLSearchParams(searchParams);
        params.set("eventId", eventId.toString());
        setSearchParams(params);
        setShowModal(false);
    };

    const previousMonth = () => {
        const params = new URLSearchParams(searchParams);
        if (currentMonth === 0) {
            params.set("calendarMonth", "11");
            params.set("calendarYear", (currentYear - 1).toString());
        } else {
            params.set("calendarMonth", (currentMonth - 1).toString());
            params.set("calendarYear", currentYear.toString());
        }
        setSearchParams(params);
    };

    const nextMonth = () => {
        const params = new URLSearchParams(searchParams);
        if (currentMonth === 11) {
            params.set("calendarMonth", "0");
            params.set("calendarYear", (currentYear + 1).toString());
        } else {
            params.set("calendarMonth", (currentMonth + 1).toString());
            params.set("calendarYear", currentYear.toString());
        }
        setSearchParams(params);
    };

    const goToToday = () => {
        const params = new URLSearchParams(searchParams);
        params.delete("calendarMonth");
        params.delete("calendarYear");
        setSearchParams(params);
    };

    return (
        <>
            {/* Calendrier avec échéances */}
            <div
                style={{
                    width: "100%",
                    background: "white",
                    borderRadius: "8px",
                    border: "1px solid #ddd",
                    pointerEvents: "auto",
                    padding: "12px"
                }}
            >
                {/* Navigation du mois */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
                    <button
                        onClick={previousMonth}
                        style={{
                            background: "white",
                            color: "#8A33A6",
                            border: "none",
                            borderRadius: "4px",
                            padding: "4px 8px",
                            cursor: "pointer",
                            fontSize: "16px",
                            fontWeight: "bold"
                        }}
                        title="Mois précédent"
                    >
                        ←
                    </button>
                    
                    <h2 
                        style={{ 
                            margin: 0, 
                            fontSize: "14px", 
                            fontWeight: "bold", 
                            color: "#8A33A6",
                            cursor: "pointer"
                        }}
                        onClick={goToToday}
                        title="Retour à aujourd'hui"
                    >
                        📅 {new Date(currentYear, currentMonth).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
                    </h2>

                    <button
                        onClick={nextMonth}
                        style={{
                            background: "white",
                            color: "#8A33A6",
                            border: "none",
                            borderRadius: "4px",
                            padding: "4px 8px",
                            cursor: "pointer",
                            fontSize: "16px",
                            fontWeight: "bold"
                        }}
                        title="Mois suivant"
                    >
                        →
                    </button>
                </div>
                
                {/* Jours de la semaine */}
                <div style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(7, 1fr)",
                    gap: "3px",
                    marginBottom: "3px"
                }}>
                    {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, i) => (
                        <div key={i} style={{
                            textAlign: "center",
                            fontSize: "10px",
                            fontWeight: "bold",
                            color: "#666"
                        }}>
                            {day}
                        </div>
                    ))}
                </div>

                {/* Grille des jours du mois */}
                <div style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(7, 1fr)",
                    gap: "3px"
                }}>
                    {(() => {
                        const firstDay = new Date(currentYear, currentMonth, 1);
                        const lastDay = new Date(currentYear, currentMonth + 1, 0);
                        const daysInMonth = lastDay.getDate();
                        
                        let startDay = firstDay.getDay();
                        startDay = startDay === 0 ? 6 : startDay - 1;

                        const days = [];
                        
                        for (let i = 0; i < startDay; i++) {
                            days.push(
                                <div key={`empty-${i}`} style={{ height: "28px" }} />
                            );
                        }

                        for (let day = 1; day <= daysInMonth; day++) {
                            const isToday = day === today.getDate() && 
                                           currentMonth === today.getMonth() && 
                                           currentYear === today.getFullYear();
                            const dateKey = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                            const hasDeadline = eventsByDay.has(dateKey);
                            
                            // Vérifier si c'est la date de l'événement sélectionné
                            const isSelectedEvent = selectedEvent?.endDate && 
                                new Date(selectedEvent.endDate).getDate() === day &&
                                new Date(selectedEvent.endDate).getMonth() === currentMonth &&
                                new Date(selectedEvent.endDate).getFullYear() === currentYear;
                            
                            // Déterminer la couleur de fond
                            let backgroundColor = "transparent";
                            if (isSelectedEvent) {
                                backgroundColor = "#8A33A6"; // Violet pour l'événement sélectionné
                            } else if (hasDeadline) {
                                backgroundColor = "#58A84C"; // Vert pour les autres événements
                            }
                            
                            // Déterminer la bordure
                            let border = "none";
                            if (isToday && !isSelectedEvent && !hasDeadline) {
                                border = "2px solid #8A33A6"; // Cadre violet pour aujourd'hui sans événement
                            }
                            
                            days.push(
                                <div
                                    key={day}
                                    onClick={() => handleDayClick(day)}
                                    style={{
                                        textAlign: "center",
                                        padding: "4px",
                                        borderRadius: "4px",
                                        fontSize: "12px",
                                        background: backgroundColor,
                                        color: (hasDeadline || isSelectedEvent) ? "white" : "#333",
                                        fontWeight: (hasDeadline || isSelectedEvent || isToday) ? "bold" : "normal",
                                        height: "28px",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        cursor: hasDeadline ? "pointer" : "default",
                                        transition: "all 0.2s",
                                        border: border
                                    }}
                                    onMouseEnter={(e) => {
                                        if (hasDeadline) {
                                            e.currentTarget.style.transform = "scale(1.1)";
                                            e.currentTarget.style.boxShadow = isSelectedEvent 
                                                ? "0 2px 8px rgba(138, 51, 166, 0.5)" 
                                                : "0 2px 8px rgba(88, 168, 76, 0.5)";
                                        }
                                    }}
                                    onMouseLeave={(e) => {
                                        if (hasDeadline) {
                                            e.currentTarget.style.transform = "scale(1)";
                                            e.currentTarget.style.boxShadow = "none";
                                        }
                                    }}
                                >
                                    {day}
                                </div>
                            );
                        }

                        return days;
                    })()}
                </div>
            </div>

            {/* Modal pour sélection multiple */}
            {showModal && (
                <div
                    style={{
                        position: "fixed",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: "rgba(0, 0, 0, 0.5)",
                        zIndex: 3000,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center"
                    }}
                    onClick={() => setShowModal(false)}
                >
                    <div
                        style={{
                            background: "white",
                            borderRadius: "8px",
                            padding: "20px",
                            maxWidth: "400px",
                            boxShadow: "0 4px 20px rgba(0,0,0,0.3)"
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 style={{ margin: "0 0 15px 0", color: "#8A33A6" }}>
                            Plusieurs événements ce jour
                        </h3>
                        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                            {selectedDayEvents.map(event => (
                                <button
                                    key={event.id}
                                    onClick={() => selectEvent(event.id)}
                                    style={{
                                        padding: "12px",
                                        background: "#58A84C",
                                        color: "white",
                                        border: "none",
                                        borderRadius: "6px",
                                        cursor: "pointer",
                                        fontSize: "14px",
                                        fontWeight: "bold",
                                        textAlign: "left",
                                        transition: "all 0.2s"
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.background = "#4a8f42";
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.background = "#58A84C";
                                    }}
                                >
                                    {event.title}
                                </button>
                            ))}
                        </div>
                        <button
                            onClick={() => setShowModal(false)}
                            style={{
                                marginTop: "15px",
                                padding: "8px",
                                background: "#ddd",
                                border: "none",
                                borderRadius: "4px",
                                cursor: "pointer",
                                width: "100%"
                            }}
                        >
                            Annuler
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}
