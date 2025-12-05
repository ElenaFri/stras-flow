import React from "react";

interface Project {
    id: number;
    name: string;
    date: string;
    startDate?: string;
    endDate?: string;
}

interface TimelineProps {
    projects: Project[];
}

export function Timeline({ projects }: TimelineProps) {
    const now = new Date();
    
    return (
        <div style={{ 
            position: "relative",
            height: "100px",
            marginBottom: "1rem",
            paddingRight: "20px"
        }}>
            {/* Conteneur de la frise avec forme de flèche */}
            <div style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: "100%",
                clipPath: "polygon(0 0, calc(100% - 20px) 0, 100% 50%, calc(100% - 20px) 100%, 0 100%)"
            }}>
                {/* Bandes de mois en arrière-plan */}
                {(() => {
                    const months = [];
                    // Afficher 6 mois : 3 avant, le mois actuel au milieu, 2 après
                    for (let i = -3; i < 3; i++) {
                        const monthDate = new Date(now.getFullYear(), now.getMonth() + i, 1);
                        const monthName = monthDate.toLocaleDateString("fr-FR", { month: "long" });
                        const bgColor = (i + 3) % 2 === 0 ? "#C997EA" : "#737373";
                        
                        // Calculer l'opacité : passé (i < 0) = 0.4, présent/futur = 1
                        const opacity = i < 0 ? 0.4 : 1;
                        
                        months.push(
                            <div key={i} style={{
                                position: "absolute",
                                left: `${((i + 3) / 6) * 100}%`,
                                width: `${100 / 6}%`,
                                height: "100%",
                                backgroundColor: bgColor,
                                opacity: opacity,
                                display: "flex",
                                alignItems: "flex-end",
                                justifyContent: "center",
                                paddingBottom: "0.5rem",
                                fontSize: "0.85rem",
                                fontWeight: "600",
                                color: "#fff",
                                textTransform: "capitalize",
                                borderRight: i < 2 ? "1px solid rgba(255,255,255,0.2)" : "none"
                            }}>
                                {monthName}
                            </div>
                        );
                    }
                    return months;
                })()}
                
                {/* Projets sur la frise */}
                {(() => {
                    // Plage de 6 mois : 3 mois avant aujourd'hui jusqu'à 3 mois après
                    const startMonth = new Date(now.getFullYear(), now.getMonth() - 3, 1);
                    const endMonth = new Date(now.getFullYear(), now.getMonth() + 3, 0);
                    const totalRange = endMonth.getTime() - startMonth.getTime();
                    
                    return projects.map((project) => {
                        // Si startDate et endDate existent, afficher une barre
                        if (project.startDate && project.endDate) {
                            const start = new Date(project.startDate);
                            const end = new Date(project.endDate);
                            
                            const startOffset = start.getTime() - startMonth.getTime();
                            const endOffset = end.getTime() - startMonth.getTime();
                            
                            const startPos = (startOffset / totalRange) * 100;
                            const endPos = (endOffset / totalRange) * 100;
                            
                            // Afficher seulement si au moins partiellement visible
                            if (endPos < 0 || startPos > 100) return null;
                            
                            // Clamper les positions pour la partie visible
                            const visibleStartPos = Math.max(0, startPos);
                            const visibleEndPos = Math.min(100, endPos);
                            const barWidth = visibleEndPos - visibleStartPos;
                            
                            return (
                                <div
                                    key={project.id}
                                    className="project-marker"
                                    style={{
                                        position: "absolute",
                                        left: `${visibleStartPos}%`,
                                        width: `${barWidth}%`,
                                        top: "50%",
                                        transform: "translateY(-50%)",
                                        height: "24px",
                                        backgroundColor: "#FFD700",
                                        border: "2px solid white",
                                        borderRadius: "12px",
                                        cursor: "pointer",
                                        boxShadow: "0 2px 4px rgba(0,0,0,0.3)",
                                        zIndex: 200
                                    }}
                                >
                                    {/* Bulle au survol */}
                                    <div className="project-tooltip" style={{
                                        position: "absolute",
                                        bottom: "calc(100% + 10px)",
                                        left: "50%",
                                        transform: "translateX(-50%)",
                                        backgroundColor: "white",
                                        color: "#000",
                                        padding: "8px 12px",
                                        borderRadius: "4px",
                                        fontSize: "0.8rem",
                                        whiteSpace: "nowrap",
                                        opacity: 0,
                                        pointerEvents: "none",
                                        transition: "opacity 0.2s",
                                        zIndex: 100,
                                        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.2)",
                                        border: "1px solid #ddd"
                                    }}>
                                        <div style={{ fontWeight: "600", marginBottom: "4px", color: "#000" }}>
                                            {project.name}
                                        </div>
                                        <div style={{ color: "#666", fontSize: "0.75rem" }}>
                                            Début: {start.toLocaleDateString("fr-FR")}
                                        </div>
                                        <div style={{ color: "#666", fontSize: "0.75rem" }}>
                                            Fin: {end.toLocaleDateString("fr-FR")}
                                        </div>
                                        {/* Flèche de la bulle */}
                                        <div style={{
                                            position: "absolute",
                                            top: "100%",
                                            left: "50%",
                                            transform: "translateX(-50%)",
                                            width: 0,
                                            height: 0,
                                            borderLeft: "5px solid transparent",
                                            borderRight: "5px solid transparent",
                                            borderTop: "5px solid white"
                                        }} />
                                    </div>
                                </div>
                            );
                        }
                        
                        // Sinon, afficher un point simple avec la date (comportement par défaut)
                        const projectDate = new Date(project.date);
                        const offset = projectDate.getTime() - startMonth.getTime();
                        const position = (offset / totalRange) * 100;
                        
                        // Afficher seulement si dans la plage visible
                        if (position < 0 || position > 100) return null;
                        
                        return (
                            <div
                                key={project.id}
                                style={{
                                    position: "absolute",
                                    left: `${position}%`,
                                    top: "50%",
                                    transform: "translate(-50%, -50%)",
                                    zIndex: 200
                                }}
                            >
                                <div 
                                    className="project-marker"
                                    style={{
                                        width: "18px",
                                        height: "18px",
                                        borderRadius: "50%",
                                        backgroundColor: "#FFD700",
                                        border: "2px solid white",
                                        cursor: "pointer",
                                        boxShadow: "0 2px 4px rgba(0,0,0,0.3)",
                                        position: "relative"
                                    }}
                                >
                                    {/* Bulle au survol */}
                                    <div className="project-tooltip" style={{
                                        position: "absolute",
                                        bottom: "calc(100% + 10px)",
                                        left: "50%",
                                        transform: "translateX(-50%)",
                                        backgroundColor: "white",
                                        color: "#000",
                                        padding: "8px 12px",
                                        borderRadius: "4px",
                                        fontSize: "0.8rem",
                                        whiteSpace: "nowrap",
                                        opacity: 0,
                                        pointerEvents: "none",
                                        transition: "opacity 0.2s",
                                        zIndex: 100,
                                        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.2)",
                                        border: "1px solid #ddd"
                                    }}>
                                        <div style={{ fontWeight: "600", marginBottom: "2px", color: "#000" }}>
                                            {project.name}
                                        </div>
                                        <div style={{ color: "#666" }}>
                                            {projectDate.toLocaleDateString("fr-FR")}
                                        </div>
                                        {/* Flèche de la bulle */}
                                        <div style={{
                                            position: "absolute",
                                            top: "100%",
                                            left: "50%",
                                            transform: "translateX(-50%)",
                                            width: 0,
                                            height: 0,
                                            borderLeft: "5px solid transparent",
                                            borderRight: "5px solid transparent",
                                            borderTop: "5px solid white"
                                        }} />
                                    </div>
                                </div>
                            </div>
                        );
                    });
                })()}
            </div>
        </div>
    );
}
