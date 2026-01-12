import React, { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatMonthName } from "~/utils/formatters";
import { calculateNextActions } from "./Timeline.utils";

type EquipmentShape = "circle" | "square" | "diamond" | "triangle";

interface Event {
  id: string | number;
  title: string;
  startDate: string;
  type?: "install" | "remove";
  equipmentSymbol?: string;
  equipmentColor?: string;
  equipmentShape?: EquipmentShape;
  equipmentTypeName?: string;
  equipmentTypeId?: number;
  poiId?: number;
}

interface TimelineProps {
  events: Event[];
  rangeStart?: string;
  rangeEnd?: string;
  eventName?: string;
  onEventFilterChange?: (filter: { typeId?: number | null; poiId?: number | null; date?: string; type?: "install" | "remove" } | null) => void;
}

const parseDate = (value?: string | null) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const formatDayWithName = (isoDate: string) => {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

export function Timeline({ events, rangeStart, rangeEnd, eventName, onEventFilterChange }: TimelineProps) {
  const [offset, setOffset] = useState(0);
  const [actionIndex, setActionIndex] = useState(0);

  const getShapeStyle = (shape: EquipmentShape | undefined, color: string) => {
    const size = 20;
    switch (shape) {
      case "square":
        return {
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: "4px",
          backgroundColor: color,
        } as React.CSSProperties;
      case "diamond":
        return {
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: "0px",
          backgroundColor: "transparent",
        } as React.CSSProperties;
      case "triangle":
        return {
          width: 0,
          height: 0,
          borderLeft: `${size / 2}px solid transparent`,
          borderRight: `${size / 2}px solid transparent`,
          borderBottom: `${size}px solid ${color}`,
          backgroundColor: "transparent",
          border: "none",
          boxShadow: "none",
          marginTop: "4px",
        } as React.CSSProperties;
      case "circle":
      default:
        return {
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: "50%",
          backgroundColor: color,
        } as React.CSSProperties;
    }
  };

  const explicitStart = parseDate(rangeStart);
  const explicitEnd = parseDate(rangeEnd);

  const inferredStart = parseDate(
    events
      .map((e) => e.startDate)
      .filter(Boolean)
      .sort()[0],
  );
  const inferredEnd = parseDate(
    events
      .map((e) => e.startDate)
      .filter(Boolean)
      .sort()
      .slice(-1)[0],
  );

  let start = explicitStart || inferredStart || new Date();
  let end = explicitEnd || inferredEnd || new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);

  if (end.getTime() <= start.getTime()) {
    end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  }

  // Ajouter 2 jours de marge pour rendre visible la dernière dépose prévue
  end = new Date(end.getTime() + 48 * 60 * 60 * 1000);

  const totalRange = end.getTime() - start.getTime();
  const daysTotal = Math.ceil(totalRange / (24 * 60 * 60 * 1000));
  const windowSize = 4; // Afficher 4 "jours" à la fois

  // Limiter l'offset
  const maxOffset = Math.max(0, daysTotal - windowSize);
  const clampedOffset = Math.min(Math.max(offset, 0), maxOffset);

  // Calculer la fenêtre visible
  const visibleStart = new Date(start.getTime() + clampedOffset * 24 * 60 * 60 * 1000);
  const visibleEnd = new Date(visibleStart.getTime() + windowSize * 24 * 60 * 60 * 1000);
  const visibleRange = visibleEnd.getTime() - visibleStart.getTime();

  const segments = 4;
  const backgroundSegments = Array.from({ length: segments }, (_, i) => {
    const segmentStart = new Date(visibleStart.getTime() + (visibleRange / segments) * i);
    const segmentEnd = new Date(visibleStart.getTime() + (visibleRange / segments) * (i + 1));
    const dayStart = segmentStart.getDate();
    const monthStart = segmentStart.getMonth() + 1;
    const dayEnd = segmentEnd.getDate();
    const monthEnd = segmentEnd.getMonth() + 1;

    const label = dayStart === dayEnd && monthStart === monthEnd
      ? `${dayStart}`
      : `${dayStart}/${monthStart}-${dayEnd}/${monthEnd}`;
    const bgColor = i % 2 === 0 ? "#C997EA" : "#737373";
    return { label, bgColor, index: i };
  });

  const canGoLeft = clampedOffset > 0;
  const canGoRight = clampedOffset < maxOffset;

  // Trouver toutes les prochaines actions à venir
  const nextActions = useMemo(() => calculateNextActions(events), [events]);
  
  // Limiter l'index au nombre d'actions disponibles
  const validActionIndex = Math.min(actionIndex, Math.max(0, nextActions.length - 1));
  const currentAction = nextActions.length > 0 ? nextActions[validActionIndex] : null;
  
  // Déterminer le label du titre
  const actionLabel = validActionIndex === 0 ? "Prochaine action :" : 
                      validActionIndex === nextActions.length - 1 ? "Fin :" : 
                      "";

  return (
    <>
      <style>
        {`
          .event-marker-wrapper:hover .event-tooltip {
            opacity: 1 !important;
            visibility: visible !important;
          }
        `}
      </style>
      {currentAction && (
        <div
          style={{
            marginBottom: "8px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            {actionLabel && (
              <span
                style={{
                  padding: "6px 12px",
                  backgroundColor: "#C997EA",
                  color: "white",
                  borderRadius: "6px",
                  fontSize: "14px",
                  fontWeight: "600",
                }}
              >
                {actionLabel}
              </span>
            )}
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
            <span
              style={{
                padding: "6px 12px",
                backgroundColor: "#8A33A6",
                color: "white",
                borderRadius: "6px",
                fontSize: "14px",
                fontWeight: "600",
              }}
            >
              le {currentAction.date.toLocaleDateString("fr-FR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}
            </span>
            <span
              style={{
                padding: "6px 12px",
                backgroundColor: "#8A33A6",
                color: "white",
                borderRadius: "6px",
                fontSize: "14px",
                fontWeight: "600",
              }}
            >
              à {currentAction.date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
            </span>
            <span
              style={{
                padding: "6px 12px",
                backgroundColor: "transparent",
                color: "#58A84C",
                border: "2px solid #58A84C",
                borderRadius: "6px",
                fontSize: "14px",
                fontWeight: "600",
              }}
            >
              {currentAction.description}
            </span>
            {nextActions.length > 1 && (
              <button
                onClick={() => {
                  const nextIndex = (validActionIndex + 1) % nextActions.length;
                  setActionIndex(nextIndex);
                  // Recentrer sur les équipements de la prochaine action
                  const nextAction = nextActions[nextIndex];
                  if (nextAction && onEventFilterChange) {
                    onEventFilterChange({
                      typeId: nextAction.firstEvent.equipmentTypeId ?? null,
                      poiId: nextAction.firstEvent.poiId ?? null,
                      date: nextAction.firstEvent.startDate,
                      type: nextAction.firstEvent.type,
                    });
                  }
                }}
                style={{
                  width: "32px",
                  height: "32px",
                  padding: 0,
                  border: "none",
                  borderRadius: "4px",
                  backgroundColor: "#C997EA",
                  color: "white",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                title="Action suivante"
              >
                <ChevronRight size={20} />
              </button>
            )}
          </div>
        </div>
      )}
      <div
        style={{
          position: "relative",
          height: "100px",
          marginBottom: "1rem",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          overflow: "visible",
          paddingTop: "30px",
        }}
      >
        {/* Bouton navigation gauche */}
        <button
          onClick={(e) => {
            e.preventDefault();
            if (canGoLeft) setOffset((o) => Math.max(0, o - 1));
          }}
          style={{
            width: "32px",
            height: "32px",
            padding: 0,
            border: "none",
            borderRadius: "4px",
            backgroundColor: canGoLeft ? "#C997EA" : "#e0e0e0",
            color: canGoLeft ? "white" : "#999",
            cursor: canGoLeft ? "pointer" : "not-allowed",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            transition: "background-color 0.2s",
            opacity: canGoLeft ? 1 : 0.5,
          }}
          title="Période précédente"
        >
          <ChevronLeft size={18} />
        </button>

        {/* Conteneur de la frise avec forme de flèche */}
        <div
          style={{
            position: "relative",
            flex: 1,
            height: "100px",
            paddingRight: "20px",
            overflow: "visible",
          }}
        >
          {/* Arrière-plan avec clipPath */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: "100%",
              clipPath:
                "polygon(0 0, calc(100% - 20px) 0, 100% 50%, calc(100% - 20px) 100%, 0 100%)",
            }}
          >
            {/* Bandes temporelles en arrière-plan */}
            {backgroundSegments.map((segment) => (
              <div
                key={segment.index}
                style={{
                  position: "absolute",
                  left: `${(segment.index / segments) * 100}%`,
                  width: `${100 / segments}%`,
                  height: "100%",
                  backgroundColor: segment.bgColor,
                  opacity: 0.9,
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "center",
                  paddingBottom: "0.4rem",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                  color: "#fff",
                  textTransform: "capitalize",
                  borderRight:
                    segment.index < segments - 1
                      ? "1px solid rgba(255,255,255,0.2)"
                      : "none",
                }}
              >
                {segment.label}
              </div>
            ))}

            {/* Événements sur la frise */}
            {(() => {
              // Grouper les événements par timestamp et dédupliquer par type d'équipement
              const groupedByTime = events.reduce((acc: Record<number, typeof events>, event) => {
                const eventDate = new Date(event.startDate);
                if (eventDate.getTime() < visibleStart.getTime()) return acc;

                const eventOffset = eventDate.getTime() - visibleStart.getTime();
                const position = (eventOffset / visibleRange) * 100;
                if (position > 100) return acc;

                const timestamp = eventDate.getTime();
                if (!acc[timestamp]) acc[timestamp] = [];

                // Vérifier si un événement du même type existe déjà à ce timestamp
                const isDuplicate = acc[timestamp].some(
                  (existing: Event) =>
                    existing.equipmentColor === event.equipmentColor &&
                    existing.equipmentShape === event.equipmentShape &&
                    existing.type === event.type
                );

                // N'ajouter que si ce n'est pas un doublon
                if (!isDuplicate) {
                  acc[timestamp].push(event);
                }

                return acc;
              }, {});

              return Object.entries(groupedByTime).map(([timestamp, groupEvents]: [string, any]) => {
                const firstEvent = groupEvents[0];
                const eventDate = new Date(firstEvent.startDate);
                const eventOffset = eventDate.getTime() - visibleStart.getTime();
                const position = (eventOffset / visibleRange) * 100;

                return (
                  <div
                    key={timestamp}
                    style={{
                      position: "absolute",
                      left: `${position}%`,
                      top: "50%",
                      transform: "translate(-50%, -50%)",
                      zIndex: 200,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "2px",
                    }}
                  >
                    {groupEvents.map((event: Event) => {
                      const color = event.equipmentColor || (event.type === "remove" ? "#FF6B6B" : "#4CAF50");
                      const shapeStyle = getShapeStyle(event.equipmentShape, color);
                      const baseStyle: React.CSSProperties = {
                        width: "20px",
                        height: "20px",
                        borderRadius: "50%",
                        backgroundColor: color,
                        border: "2px solid white",
                        cursor: "pointer",
                        boxShadow: "0 2px 4px rgba(0,0,0,0.3)",
                        position: "relative",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      };

                      // Compter le nombre d'équipements du même type à ce timestamp
                      const equipmentCount = events.filter(
                        (ev) =>
                          new Date(ev.startDate).getTime() === eventDate.getTime() &&
                          ev.equipmentColor === event.equipmentColor &&
                          ev.equipmentShape === event.equipmentShape &&
                          ev.type === event.type
                      ).length;

                      // Séparer le style de transformation
                      const { transform, ...shapeStyleWithoutTransform } = shapeStyle;

                      return (
                        <div
                          key={event.id}
                          className="event-marker-wrapper"
                          style={{
                            position: "relative",
                            cursor: "pointer",
                          }}
                          onClick={() => {
                            onEventFilterChange?.({
                              typeId: event.equipmentTypeId ?? null,
                              poiId: event.poiId ?? null,
                              date: event.startDate,
                              type: event.type,
                            });
                          }}
                        >
                          <div
                            className="event-marker"
                            style={{
                              ...baseStyle,
                              ...(event.equipmentShape === "diamond"
                                ? { ...shapeStyleWithoutTransform, backgroundColor: "transparent", border: "none" }
                                : shapeStyle
                              )
                            }}
                          >
                            {/* Appliquer la rotation uniquement à l'élément visuel interne pour le losange */}
                            {event.equipmentShape === "diamond" && (
                              <div
                                style={{
                                  position: "absolute",
                                  width: "100%",
                                  height: "100%",
                                  backgroundColor: color,
                                  borderRadius: "4px",
                                  transform: "rotate(45deg)",
                                  border: "2px solid white",
                                  top: 0,
                                  left: 0,
                                }}
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              });
            })()}
          </div>

          {/* Tooltips en dehors du clipPath */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: "100%",
              pointerEvents: "none",
            }}
          >
            {(() => {
              const groupedByTime = events.reduce((acc: Record<number, typeof events>, event) => {
                const eventDate = new Date(event.startDate);
                if (eventDate.getTime() < visibleStart.getTime()) return acc;

                const eventOffset = eventDate.getTime() - visibleStart.getTime();
                const position = (eventOffset / visibleRange) * 100;
                if (position > 100) return acc;

                const timestamp = eventDate.getTime();
                if (!acc[timestamp]) acc[timestamp] = [];

                const isDuplicate = acc[timestamp].some(
                  (existing: Event) =>
                    existing.equipmentColor === event.equipmentColor &&
                    existing.equipmentShape === event.equipmentShape &&
                    existing.type === event.type
                );

                if (!isDuplicate) {
                  acc[timestamp].push(event);
                }

                return acc;
              }, {});

              return Object.entries(groupedByTime).map(([timestamp, groupEvents]: [string, any]) => {
                const firstEvent = groupEvents[0];
                const eventDate = new Date(firstEvent.startDate);
                const eventOffset = eventDate.getTime() - visibleStart.getTime();
                const position = (eventOffset / visibleRange) * 100;

                return (
                  <div
                    key={`tooltip-${timestamp}`}
                    style={{
                      position: "absolute",
                      left: `${position}%`,
                      top: "50%",
                      transform: "translate(-50%, -50%)",
                      zIndex: 1000,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "2px",
                      pointerEvents: "auto",
                    }}
                  >
                    {groupEvents.map((event: Event) => {
                      const eventCount = events.filter(
                        (ev) =>
                          new Date(ev.startDate).getTime() === eventDate.getTime() &&
                          ev.equipmentColor === event.equipmentColor &&
                          ev.equipmentShape === event.equipmentShape &&
                          ev.type === event.type
                      ).length;

                      return (
                        <div
                          key={`tooltip-marker-${event.id}`}
                          className="event-marker-wrapper"
                          style={{
                            position: "relative",
                            width: "20px",
                            height: "20px",
                            cursor: "pointer",
                          }}
                          onClick={() => {
                            onEventFilterChange?.({
                              typeId: event.equipmentTypeId ?? null,
                              poiId: event.poiId ?? null,
                              date: event.startDate,
                              type: event.type,
                            });
                          }}
                        >
                          {/* Tooltip */}
                          <div
                            className="event-tooltip"
                            style={{
                              position: "absolute",
                              bottom: "calc(100% + 8px)",
                              left: "50%",
                              transform: "translateX(-50%)",
                              backgroundColor: "rgba(0, 0, 0, 0.9)",
                              color: "white",
                              padding: "8px 12px",
                              borderRadius: "6px",
                              fontSize: "0.75rem",
                              whiteSpace: "nowrap",
                              zIndex: 1000,
                              opacity: 0,
                              visibility: "hidden",
                              transition: "opacity 0.2s, visibility 0.2s",
                              pointerEvents: "none",
                              boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
                            }}
                          >
                            {event.equipmentTypeName && (
                              <div style={{ fontWeight: 600, marginBottom: "4px" }}>
                                {event.equipmentTypeName}
                              </div>
                            )}
                            <div style={{ fontSize: "0.75rem", fontWeight: 600, color: event.type === "remove" ? "#FFB3B3" : "#A5D6A7" }}>
                              {event.type === "remove" ? "Dépose" : "Installation"}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              });
            })()}
          </div>
        </div>

        {/* Bouton navigation droite */}
        <button
          onClick={(e) => {
            e.preventDefault();
            if (canGoRight) setOffset((o) => o + 1);
          }}
          style={{
            width: "32px",
            height: "32px",
            padding: 0,
            border: "none",
            borderRadius: "4px",
            backgroundColor: canGoRight ? "#C997EA" : "#e0e0e0",
            color: canGoRight ? "white" : "#999",
            cursor: canGoRight ? "pointer" : "not-allowed",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            transition: "background-color 0.2s",
            opacity: canGoRight ? 1 : 0.5,
          }}
          title="Période suivante"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </>
  );
}
