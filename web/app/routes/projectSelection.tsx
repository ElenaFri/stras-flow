import { useState } from "react";
import {
  useLoaderData,
  useNavigate,
  redirect,
  useSearchParams,
  Outlet,
} from "react-router";
import { API_BASE_URL } from "~/components/map/constants";
import { AddUserModal } from "~/components/staff/AddUserModal";
import { LogoutButton } from "~/components/projectSelection/LogoutButton";
import { EventsPanel } from "~/components/projectSelection/EventsPanel";
import { UsersPanel } from "~/components/projectSelection/UsersPanel";
import { updateUser, deleteUser, deleteEvent } from "~/components/projectSelection/handlers";
import type { User } from "~/components/staff/UserListItem";

interface Event {
  id: number;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
}

export function meta() {
  return [
    { title: "Sélection de l'Événement - Stras' Flow" },
    { name: "description", content: "Sélectionnez un événement" },
  ];
}

export async function loader() {
  const [eventsRes, usersRes] = await Promise.all([
    fetch(`${API_BASE_URL}/events`),
    fetch(`${API_BASE_URL}/users`),
  ]);

  const events = eventsRes.ok ? await eventsRes.json() : [];
  const users: User[] = usersRes.ok ? await usersRes.json() : [];

  // Trier les utilisateurs par ordre alphabétique
  users.sort((a, b) => {
    const lastNameCompare = a.lastName.localeCompare(b.lastName);
    if (lastNameCompare !== 0) return lastNameCompare;
    return a.firstName.localeCompare(b.firstName);
  });

  return { events, users };
}

export async function clientLoader({
  serverLoader,
}: {
  serverLoader: () => Promise<any>;
}) {
  if (
    typeof window !== "undefined" &&
    sessionStorage.getItem("authenticated") !== "true"
  ) {
    throw redirect("/");
  }
  return serverLoader();
}

export default function ProjectSelection({ loaderData }: any) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const ld = loaderData || useLoaderData?.();
  const events = ld && (ld as any).events ? (ld as any).events : [];
  const users = ld && (ld as any).users ? (ld as any).users : [];

  // Dériver selectedEvent depuis l'URL (approche React Router Framework)
  const eventId = searchParams.get("eventId");
  const selectedEvent = eventId
    ? events.find((e: Event) => e.id.toString() === eventId)
    : null;

  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [hoveredPanel, setHoveredPanel] = useState<"events" | "users">(
    "events",
  );

  const handleEventChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newEventId = e.target.value;
    const params = new URLSearchParams(searchParams);
    if (newEventId) {
      params.set("eventId", newEventId);
    } else {
      params.delete("eventId");
    }
    setSearchParams(params);
  };

  const handleSelectEvent = () => {
    if (selectedEvent) navigate(`/map?eventId=${selectedEvent.id}`);
  };

  const handleAddEvent = () => {
    navigate("/projectSelection/events/new?step=1");
  };

  const handleEditEvent = () => {
    if (!selectedEvent) {
      alert("Veuillez d'abord sélectionner un événement à modifier");
      return;
    }
    navigate(`/projectSelection/events/${selectedEvent.id}/edit`);
  };

  const handleDeleteEvent = async () => {
    if (!selectedEvent) {
      alert("Veuillez d'abord sélectionner un événement à supprimer");
      return;
    }

    if (!confirm(`Supprimer l'événement "${selectedEvent.title}" ?`)) {
      return;
    }

    const success = await deleteEvent(selectedEvent.id);
    if (success) {
      window.location.reload();
    } else {
      alert("Erreur lors de la suppression de l'événement");
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("authenticated");
    navigate("/");
  };

  const handleUpdateUser = async (userId: number, updates: Partial<User>) => {
    const success = await updateUser(userId, updates);
    if (success) {
      window.location.reload();
    }
  };

  const handleDeleteUser = async (userId: number) => {
    const success = await deleteUser(userId);
    if (success) {
      window.location.reload();
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        background: "#58A84C",
        padding: "40px",
        gap: "40px",
        position: "relative",
      }}
    >
      <LogoutButton onLogout={handleLogout} />

      <EventsPanel
        events={events}
        selectedEvent={selectedEvent}
        hoveredPanel={hoveredPanel}
        onHoverEnter={() => setHoveredPanel("events")}
        onEventChange={handleEventChange}
        onSelectEvent={handleSelectEvent}
        onAddEvent={handleAddEvent}
        onEditEvent={handleEditEvent}
        onDeleteEvent={handleDeleteEvent}
      />

      <UsersPanel
        users={users}
        selectedUserId={selectedUserId}
        editingUserId={editingUserId}
        hoveredPanel={hoveredPanel}
        onHoverEnter={() => setHoveredPanel("users")}
        onSelectUser={setSelectedUserId}
        onStartEdit={(userId) => {
          setEditingUserId(userId);
          setSelectedUserId(userId);
        }}
        onCancelEdit={() => setEditingUserId(null)}
        onSaveUser={handleUpdateUser}
        onDeleteUser={handleDeleteUser}
        onAddUser={() => setShowAddUserModal(true)}
      />

      {showAddUserModal && (
        <AddUserModal
          onClose={() => setShowAddUserModal(false)}
          onSuccess={() => {
            setShowAddUserModal(false);
            window.location.reload();
          }}
        />
      )}

      <Outlet />
    </div>
  );
}
