import { useNavigate, useOutletContext } from "react-router";
import type { LoaderFunctionArgs } from "react-router";

export async function loader({ request }: LoaderFunctionArgs) {
    return null;
}

export default function DeadlinesPanel() {
    const navigate = useNavigate();
    const context = useOutletContext<{ projects?: any[] }>();
    const projects = context?.projects || [];

    // Obtenir la date actuelle
    const today = new Date();
    const formattedToday = today.toLocaleDateString('fr-FR', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    // Trier les projets par date de fin (les plus proches en premier)
    const sortedProjects = [...projects]
        .filter(p => p.endDate) // Seulement ceux qui ont une date de fin
        .sort((a, b) => {
            const dateA = new Date(a.endDate).getTime();
            const dateB = new Date(b.endDate).getTime();
            return dateA - dateB;
        });

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    const getDaysRemaining = (endDate: string) => {
        const end = new Date(endDate);
        const now = new Date();
        const diffTime = end.getTime() - now.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays;
    };

    const getStatusColor = (daysRemaining: number) => {
        if (daysRemaining < 0) return '#E74C3C'; // Rouge - Terminé
        if (daysRemaining <= 7) return '#E67E22'; // Orange - Urgent
        if (daysRemaining <= 30) return '#F39C12'; // Jaune - Proche
        return '#27AE60'; // Vert - OK
    };

    return (
        <div
            style={{
                position: "fixed",
                top: "20px",
                left: "20px",
                width: "380px",
                maxHeight: "calc(100vh - 40px)",
                overflowY: "auto",
                zIndex: 1000,
                background: "white",
                borderRadius: "12px",
                boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
                pointerEvents: "auto"
            }}
        >
            {/* Header avec calendrier */}
            <div style={{
                    padding: "20px",
                    borderBottom: "1px solid #E0E0E0",
                    background: "linear-gradient(135deg, #8A33A6 0%, #6B2589 100%)",
                    color: "white",
                    borderTopLeftRadius: "12px",
                    borderTopRightRadius: "12px"
                }}>
                    <h2 style={{ margin: 0, fontSize: "20px", fontWeight: "bold", marginBottom: "15px" }}>
                        📅 Échéances des projets
                    </h2>
                    
                    {/* Calendrier du mois actuel */}
                    <div style={{
                        background: "rgba(255,255,255,0.15)",
                        padding: "15px",
                        borderRadius: "8px",
                    }}>
                        {/* Nom du mois et année */}
                        <div style={{
                            textAlign: "center",
                            fontWeight: "bold",
                            fontSize: "16px",
                            marginBottom: "10px"
                        }}>
                            {today.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
                        </div>

                        {/* Jours de la semaine */}
                        <div style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(7, 1fr)",
                            gap: "4px",
                            marginBottom: "4px"
                        }}>
                            {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, i) => (
                                <div key={i} style={{
                                    textAlign: "center",
                                    fontSize: "11px",
                                    fontWeight: "bold",
                                    opacity: 0.8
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
                                const year = today.getFullYear();
                                const month = today.getMonth();
                                const firstDay = new Date(year, month, 1);
                                const lastDay = new Date(year, month + 1, 0);
                                const daysInMonth = lastDay.getDate();
                                
                                // Jour de la semaine du premier jour (0=Dimanche, 1=Lundi, etc.)
                                let startDay = firstDay.getDay();
                                // Convertir pour que Lundi = 0
                                startDay = startDay === 0 ? 6 : startDay - 1;

                                const days = [];
                                
                                // Cases vides avant le premier jour
                                for (let i = 0; i < startDay; i++) {
                                    days.push(
                                        <div key={`empty-${i}`} style={{ height: "28px" }} />
                                    );
                                }

                                // Jours du mois
                                for (let day = 1; day <= daysInMonth; day++) {
                                    const isToday = day === today.getDate();
                                    days.push(
                                        <div
                                            key={day}
                                            style={{
                                                textAlign: "center",
                                                padding: "4px",
                                                borderRadius: "4px",
                                                fontSize: "13px",
                                                background: isToday ? "white" : "transparent",
                                                color: isToday ? "#8A33A6" : "white",
                                                fontWeight: isToday ? "bold" : "normal",
                                                height: "28px",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center"
                                            }}
                                        >
                                            {day}
                                        </div>
                                    );
                                }

                                return days;
                            })()}
                        </div>

                        {/* Date complète du jour */}
                        <div style={{
                            textAlign: "center",
                            marginTop: "10px",
                            fontSize: "12px",
                            opacity: 0.9
                        }}>
                            Aujourd'hui : {formattedToday}
                        </div>
                    </div>
                </div>

                {/* Liste des projets */}
                <div style={{ padding: "20px" }}>
                    {sortedProjects.length === 0 ? (
                        <div style={{
                            textAlign: "center",
                            padding: "40px 20px",
                            color: "#999"
                        }}>
                            <div style={{ fontSize: "48px", marginBottom: "10px" }}>📋</div>
                            <p>Aucun projet avec échéance</p>
                        </div>
                    ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                            {sortedProjects.map((project) => {
                                const daysRemaining = getDaysRemaining(project.endDate);
                                const statusColor = getStatusColor(daysRemaining);
                                const isFinished = daysRemaining < 0;

                                return (
                                    <div
                                        key={project.id}
                                        style={{
                                            border: `2px solid ${statusColor}`,
                                            borderRadius: "8px",
                                            padding: "15px",
                                            background: isFinished ? "#F8F8F8" : "white",
                                            cursor: "pointer",
                                            transition: "all 0.2s",
                                            position: "relative"
                                        }}
                                        onClick={() => {
                                            navigate(`/map?eventId=${project.id}`);
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.transform = "translateX(5px)";
                                            e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.15)";
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.transform = "translateX(0)";
                                            e.currentTarget.style.boxShadow = "none";
                                        }}
                                    >
                                        {/* Barre de statut */}
                                        <div style={{
                                            position: "absolute",
                                            top: 0,
                                            left: 0,
                                            width: "4px",
                                            height: "100%",
                                            background: statusColor,
                                            borderTopLeftRadius: "6px",
                                            borderBottomLeftRadius: "6px"
                                        }} />

                                        {/* Nom du projet */}
                                        <div style={{
                                            fontWeight: "bold",
                                            fontSize: "16px",
                                            marginBottom: "8px",
                                            color: "#2E2E2E",
                                            paddingLeft: "8px"
                                        }}>
                                            {project.name}
                                        </div>

                                        {/* Dates */}
                                        <div style={{
                                            fontSize: "13px",
                                            color: "#666",
                                            marginBottom: "8px",
                                            paddingLeft: "8px"
                                        }}>
                                            <div>
                                                📍 Début : {project.startDate ? formatDate(project.startDate) : "Non défini"}
                                            </div>
                                            <div>
                                                🏁 Fin : {formatDate(project.endDate)}
                                            </div>
                                        </div>

                                        {/* Badge de statut */}
                                        <div style={{
                                            display: "inline-block",
                                            padding: "4px 12px",
                                            borderRadius: "12px",
                                            fontSize: "12px",
                                            fontWeight: "bold",
                                            background: statusColor,
                                            color: "white",
                                            marginLeft: "8px"
                                        }}>
                                            {isFinished
                                                ? `Terminé depuis ${Math.abs(daysRemaining)} jour${Math.abs(daysRemaining) > 1 ? 's' : ''}`
                                                : daysRemaining === 0
                                                    ? "Aujourd'hui !"
                                                    : daysRemaining === 1
                                                        ? "Demain"
                                                        : `Dans ${daysRemaining} jours`
                                            }
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
        </div>
    );
}
