import { Plus, Pencil, Trash2 } from "lucide-react";
import { DeadlinesPanel } from "~/components/map/DeadlinesPanel";

interface Event {
  id: number;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
}

export interface EventsPanelProps {
  events: Event[];
  selectedEvent: Event | null;
  hoveredPanel: "events" | "users";
  onHoverEnter: () => void;
  onEventChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onSelectEvent: () => void;
  onAddEvent: () => void;
  onEditEvent: () => void;
  onDeleteEvent: () => void;
}

/**
 * Panneau de sélection d'événement
 */
export function EventsPanel({
  events,
  selectedEvent,
  hoveredPanel,
  onHoverEnter,
  onEventChange,
  onSelectEvent,
  onAddEvent,
  onEditEvent,
  onDeleteEvent,
}: EventsPanelProps) {
  return (
    <div
      onMouseEnter={onHoverEnter}
      style={{
        background: "white",
        borderRadius: "12px",
        overflow: "hidden",
        maxHeight: "calc(100vh - 80px)",
        display: "flex",
        flexDirection: "column",
        width: "400px",
        flex: "0 0 400px",
        boxShadow: "0 8px 32px rgba(0,0,0,0.2)",
        opacity: hoveredPanel === "events" ? 1 : 0.5,
        transition: "opacity 0.3s ease",
      }}
    >
      {/* Header rose */}
      <div
        style={{
          backgroundColor: "#C997EA",
          padding: "1rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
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
          Événements
        </h2>
        <div style={{ display: "flex", gap: "8px" }}>
          <button
            onClick={onEditEvent}
            disabled={!selectedEvent}
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "50%",
              border: "none",
              backgroundColor: selectedEvent ? "#58A84C" : "#ccc",
              cursor: selectedEvent ? "pointer" : "not-allowed",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#000",
              opacity: selectedEvent ? 1 : 0.6,
            }}
            title="Modifier l'événement sélectionné"
          >
            <Pencil size={18} />
          </button>
          <button
            onClick={onDeleteEvent}
            disabled={!selectedEvent}
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "50%",
              border: "none",
              backgroundColor: selectedEvent ? "#E74C3C" : "#ccc",
              cursor: selectedEvent ? "pointer" : "not-allowed",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#000",
              opacity: selectedEvent ? 1 : 0.6,
            }}
            title="Supprimer l'événement sélectionné"
          >
            <Trash2 size={18} />
          </button>
          <button
            onClick={onAddEvent}
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "50%",
              border: "none",
              backgroundColor: "#D8B51E",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#000",
            }}
            title="Ajouter un événement"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      {/* Contenu scrollable */}
      <div
        style={{
          overflowY: "auto",
          flex: 1,
          padding: "1rem",
        }}
      >
        <p style={{ fontSize: "14px", color: "#666", margin: "0 0 16px 0" }}>
          Sur quel événement allez-vous travailler ?
        </p>

        <EventSelector
          events={events}
          selectedEvent={selectedEvent}
          onChange={onEventChange}
        />

        <EventDescription description={selectedEvent?.description || ""} />

        <button
          onClick={onSelectEvent}
          disabled={!selectedEvent}
          style={{
            width: "100%",
            padding: "10px",
            background: selectedEvent ? "#8A33A6" : "#ccc",
            color: "white",
            border: "none",
            borderRadius: "6px",
            fontSize: "14px",
            fontWeight: "600",
            cursor: selectedEvent ? "pointer" : "not-allowed",
            marginBottom: "16px",
          }}
        >
          Accéder à l'événement
        </button>

        <DeadlinesPanel events={events} />
      </div>
    </div>
  );
}

function EventSelector({
  events,
  selectedEvent,
  onChange,
}: {
  events: Event[];
  selectedEvent: Event | null;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
}) {
  return (
    <div style={{ marginBottom: "16px" }}>
      <label
        style={{
          display: "block",
          fontSize: "13px",
          fontWeight: "600",
          color: "#333",
          marginBottom: "6px",
        }}
      >
        Événement
      </label>
      <select
        value={selectedEvent?.id || ""}
        onChange={onChange}
        style={{
          width: "100%",
          padding: "6px 10px",
          fontSize: "13px",
          border: "1px solid #ddd",
          borderRadius: "6px",
          color: "#000",
          backgroundColor: "white",
        }}
      >
        <option value="">Sélectionner</option>
        {events.map((event: Event) => (
          <option key={event.id} value={event.id}>
            {event.title}
          </option>
        ))}
      </select>
    </div>
  );
}

function EventDescription({ description }: { description: string }) {
  if (!description) return null;

  return (
    <div style={{ marginBottom: "16px" }}>
      <label
        style={{
          display: "block",
          fontSize: "13px",
          fontWeight: "600",
          color: "#333",
          marginBottom: "6px",
        }}
      >
        Description
      </label>
      <p
        style={{
          margin: 0,
          padding: "8px",
          fontSize: "13px",
          color: "#666",
          background: "#f9f9f9",
          borderRadius: "6px",
          lineHeight: "1.5",
        }}
      >
        {description}
      </p>
    </div>
  );
}
