import React from "react";
import { ViewOnMapButton } from "~/components/shared/ViewOnMapButton";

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

export interface SelectableItem {
  id: number;
  title?: string;
  name?: string;
  startDate?: string;
  endDate?: string;
  date?: string;
  geometries?: Array<{
    id: number;
    type: string;
    points: PointOfInterest[];
  }>;
}

interface ItemSelectorProps {
  items: SelectableItem[];
  selectedItem: SelectableItem | null;
  onSelectItem: (item: SelectableItem | null) => void;
  onSelectPoint: (point: PointOfInterest) => void;
  getDaysUntil?: (dateStr: string) => string;
  getItemPoints?: (item: SelectableItem) => PointOfInterest[];
  getItemStatus?: (
    item: SelectableItem,
  ) => { color: string; message: string; needsButton?: boolean } | null;
  filteredPoints?: PointOfInterest[];
  headerTitle?: string;
  mode?: "event" | "project";
}

export function ItemSelector({
  items,
  selectedItem,
  onSelectItem,
  onSelectPoint,
  getDaysUntil: _getDaysUntil,
  getItemPoints,
  getItemStatus,
  filteredPoints,
  headerTitle = "Événements",
  mode = "event",
}: ItemSelectorProps) {
  const formatDate = (dateStr: string | undefined) => {
    if (!dateStr) return "Date non définie";
    const date = new Date(dateStr);
    return date.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const getPoints = (item: SelectableItem) => {
    if (filteredPoints) return filteredPoints;
    if (getItemPoints) return getItemPoints(item);
    return [];
  };

  const getDisplayDates = (item: SelectableItem) => {
    if (mode === "event") {
      return {
        start: formatDate(item.startDate),
        end: formatDate(item.endDate),
      };
    }
    return {
      single: formatDate(item.date),
    };
  };

  return (
    <div
      style={{
        backgroundColor: "white",
        borderRadius: "8px",
        overflow: "hidden",
        maxHeight: "calc(100vh - 200px)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        style={{
          backgroundColor: "#C997EA",
          padding: "1rem",
          borderBottom: "1px solid #ddd",
        }}
      >
        <h2
          style={{
            margin: 0,
            color: "#000",
            fontSize: "1.25rem",
            fontWeight: "600",
          }}
        >
          {filteredPoints ? "Points à sécuriser" : headerTitle}
        </h2>
      </div>

      <div style={{ overflowY: "auto", flex: 1 }}>
        {filteredPoints ? (
          <div style={{ padding: "0.5rem" }}>
            {filteredPoints.map((point) => (
              <button
                key={point.id}
                onClick={() => onSelectPoint(point)}
                style={{
                  width: "100%",
                  padding: "1rem",
                  backgroundColor: "white",
                  border: "1px solid #ddd",
                  borderRadius: "8px",
                  marginBottom: "0.5rem",
                  cursor: "pointer",
                  textAlign: "left",
                  transition: "all 0.2s",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = "#f9f9f9";
                  e.currentTarget.style.borderColor = "#C997EA";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "white";
                  e.currentTarget.style.borderColor = "#ddd";
                }}
              >
                <div
                  style={{
                    fontWeight: "bold",
                    marginBottom: "0.5rem",
                    color: "#000",
                  }}
                >
                  {point.name}
                </div>
                {point.address && (
                  <div
                    style={{
                      fontSize: "0.875rem",
                      color: "#666",
                      marginBottom: "0.25rem",
                    }}
                  >
                    📍 {point.address}
                  </div>
                )}
                {point.comment && (
                  <div
                    style={{
                      fontSize: "0.875rem",
                      color: "#666",
                      marginBottom: "0.25rem",
                    }}
                  >
                    💬 {point.comment}
                  </div>
                )}
                {point.equipments && point.equipments.length > 0 && (
                  <div style={{ marginTop: "0.5rem" }}>
                    <ul
                      style={{
                        margin: 0,
                        paddingLeft: "1.5rem",
                        fontSize: "0.875rem",
                        color: "#555",
                      }}
                    >
                      {point.equipments.map((eq) => (
                        <li key={eq.id} style={{ marginBottom: "0.25rem" }}>
                          {eq.type.name} : {eq.elements}
                          {eq.elementLength
                            ? ` (${eq.elementLength}m/élément)`
                            : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {point.expectedInstall && point.expectedRemove && (
                  <div
                    style={{
                      fontSize: "0.75rem",
                      color: "#8A33A6",
                      marginTop: "0.5rem",
                    }}
                  >
                    📅 Mise en place et retrait prévus
                  </div>
                )}
                {point.expectedInstall && !point.expectedRemove && (
                  <div
                    style={{
                      fontSize: "0.75rem",
                      color: "#8A33A6",
                      marginTop: "0.5rem",
                    }}
                  >
                    📅 Mise en place prévue
                  </div>
                )}
                {!point.expectedInstall && point.expectedRemove && (
                  <div
                    style={{
                      fontSize: "0.75rem",
                      color: "#d32f2f",
                      marginTop: "0.5rem",
                    }}
                  >
                    📅 Retrait prévu
                  </div>
                )}
                <ViewOnMapButton lat={point.lat} lon={point.lon} />
              </button>
            ))}
          </div>
        ) : (
          <div style={{ padding: "0.5rem" }}>
            {items.map((item) => {
              const points = getPoints(item);
              const status = getItemStatus ? getItemStatus(item) : null;
              const dates = getDisplayDates(item);
              const isSelected = selectedItem?.id === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => onSelectItem(isSelected ? null : item)}
                  style={{
                    width: "100%",
                    padding: "1rem",
                    backgroundColor: isSelected ? "#f0e6f6" : "white",
                    border: isSelected
                      ? "2px solid #C997EA"
                      : "1px solid #ddd",
                    borderRadius: "8px",
                    marginBottom: "0.5rem",
                    cursor: "pointer",
                    textAlign: "left",
                    transition: "all 0.2s",
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.backgroundColor = "#f9f9f9";
                      e.currentTarget.style.borderColor = "#C997EA";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.backgroundColor = "white";
                      e.currentTarget.style.borderColor = "#ddd";
                    }
                  }}
                >
                  <div
                    style={{
                      fontWeight: "bold",
                      marginBottom: "0.5rem",
                      color: "#000",
                    }}
                  >
                    {item.title || item.name || `Item ${item.id}`}
                  </div>
                  <div style={{ fontSize: "0.875rem", color: "#666" }}>
                    {mode === "event" && dates.start && dates.end ? (
                      <>
                        Du {dates.start} au {dates.end}
                      </>
                    ) : (
                      dates.single && <>{dates.single}</>
                    )}
                  </div>

                  {status && (
                    <div
                      style={{
                        marginTop: "0.5rem",
                        padding: "0.5rem",
                        backgroundColor: status.color,
                        borderRadius: "4px",
                        fontSize: "0.875rem",
                        color: "#000",
                      }}
                    >
                      {status.message}
                    </div>
                  )}

                  {isSelected && points.length > 0 && (
                    <div
                      style={{
                        marginTop: "1rem",
                        paddingTop: "1rem",
                        borderTop: "1px solid #ddd",
                      }}
                    >
                      <div
                        style={{
                          fontWeight: "600",
                          marginBottom: "0.5rem",
                          color: "#000",
                        }}
                      >
                        Points à sécuriser ({points.length})
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                        {points.map((point) => (
                          <button
                            key={point.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectPoint(point);
                            }}
                            style={{
                              padding: "0.75rem",
                              backgroundColor: "#f9f9f9",
                              border: "1px solid #e0e0e0",
                              borderRadius: "6px",
                              cursor: "pointer",
                              textAlign: "left",
                              transition: "all 0.2s",
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = "#fff";
                              e.currentTarget.style.borderColor = "#C997EA";
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = "#f9f9f9";
                              e.currentTarget.style.borderColor = "#e0e0e0";
                            }}
                          >
                            <div
                              style={{
                                fontWeight: "500",
                                marginBottom: "0.25rem",
                                color: "#000",
                              }}
                            >
                              {point.name}
                            </div>
                            {point.address && (
                              <div
                                style={{
                                  fontSize: "0.75rem",
                                  color: "#666",
                                }}
                              >
                                📍 {point.address}
                              </div>
                            )}
                            {point.comment && (
                              <div
                                style={{
                                  fontSize: "0.75rem",
                                  color: "#666",
                                  marginTop: "0.25rem",
                                }}
                              >
                                💬 {point.comment}
                              </div>
                            )}
                            {point.expectedInstall && (
                              <div
                                style={{
                                  fontSize: "0.75rem",
                                  color: "#8A33A6",
                                  marginTop: "0.25rem",
                                }}
                              >
                                À mettre en place
                              </div>
                            )}
                            {point.expectedRemove && (
                              <div
                                style={{
                                  fontSize: "0.75rem",
                                  color: "#d32f2f",
                                  marginTop: "0.25rem",
                                }}
                              >
                                À retirer
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
