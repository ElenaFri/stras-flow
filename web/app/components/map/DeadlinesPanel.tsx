import { useNavigate, useSearchParams } from "react-router";
import { useState } from "react";

interface DeadlinesPanelProps {
    projects: any[];
}

export function DeadlinesPanel({ projects }: DeadlinesPanelProps) {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const [showModal, setShowModal] = useState(false);
    const [selectedDayProjects, setSelectedDayProjects] = useState<any[]>([]);
    
    const today = new Date();
    
    const [currentYear, setCurrentYear] = useState(today.getFullYear());
    const [currentMonth, setCurrentMonth] = useState(today.getMonth());
    const [lastSelectedEventId, setLastSelectedEventId] = useState<string | null>(null);
    
    // Dériver le projet sélectionné
    const eventId = searchParams.get("eventId");
    const selectedProject = eventId ? projects.find(p => p.id.toString() === eventId) : null;
    
    // Mettre à jour le mois UNIQUEMENT quand un nouveau projet est sélectionné (pas à chaque render)
    if (eventId !== lastSelectedEventId) {
        setLastSelectedEventId(eventId);
        if (selectedProject?.startDate) {
            const startDate = new Date(selectedProject.startDate);
            setCurrentYear(startDate.getFullYear());
            setCurrentMonth(startDate.getMonth());
        }
    }

    // Créer un map des projets par jour (date de début)
    const projectsByDay = new Map<string, any[]>();
    projects.forEach(project => {
        if (project.startDate) {
            const startDate = new Date(project.startDate);
            const dateKey = `${startDate.getFullYear()}-${String(startDate.getMonth()).padStart(2, '0')}-${String(startDate.getDate()).padStart(2, '0')}`;
            if (!projectsByDay.has(dateKey)) {
                projectsByDay.set(dateKey, []);
            }
            projectsByDay.get(dateKey)!.push(project);
        }
    });


    const handleDayClick = (day: number) => {
        const dateKey = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayProjects = projectsByDay.get(dateKey) || [];

        if (dayProjects.length === 0) {
            return; // Pas de projet ce jour
        } else if (dayProjects.length === 1) {
            // Un seul projet : sélectionner directement
            const params = new URLSearchParams(searchParams);
            params.set("eventId", dayProjects[0].id.toString());
            setSearchParams(params);
        } else {
            // Plusieurs projets : afficher le modal
            setSelectedDayProjects(dayProjects);
            setShowModal(true);
        }
    };

    const selectProject = (projectId: number) => {
        const params = new URLSearchParams(searchParams);
        params.set("eventId", projectId.toString());
        setSearchParams(params);
        setShowModal(false);
    };

    const previousMonth = () => {
        if (currentMonth === 0) {
            setCurrentMonth(11);
            setCurrentYear(currentYear - 1);
        } else {
            setCurrentMonth(currentMonth - 1);
        }
    };

    const nextMonth = () => {
        if (currentMonth === 11) {
            setCurrentMonth(0);
            setCurrentYear(currentYear + 1);
        } else {
            setCurrentMonth(currentMonth + 1);
        }
    };

    const goToToday = () => {
        setCurrentYear(today.getFullYear());
        setCurrentMonth(today.getMonth());
    };

    return (
        <>
            {/* Calendrier avec échéances */}
            <div
                style={{
                    position: "fixed",
                    top: "170px",
                    left: "80px",
                    width: "280px",
                    zIndex: 1000,
                    background: "white",
                    borderRadius: "8px",
                    boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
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
                            const hasDeadline = projectsByDay.has(dateKey);
                            
                            // Vérifier si c'est la date de l'événement sélectionné
                            const isSelectedEvent = selectedProject?.startDate && 
                                new Date(selectedProject.startDate).getDate() === day &&
                                new Date(selectedProject.startDate).getMonth() === currentMonth &&
                                new Date(selectedProject.startDate).getFullYear() === currentYear;
                            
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
                            Plusieurs projets ce jour
                        </h3>
                        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                            {selectedDayProjects.map(project => (
                                <button
                                    key={project.id}
                                    onClick={() => selectProject(project.id)}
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
                                    {project.name}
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
