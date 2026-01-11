import { useState } from "react";
import {
  useLoaderData,
  useNavigate,
  redirect,
  useSearchParams,
  useFetcher,
  useRevalidator,
  Outlet,
} from "react-router";
import type { ActionFunctionArgs } from "react-router";
import { API_BASE_URL } from "~/components/map/constants";
import { toast } from "~/utils/toast";
import { AddUserModal } from "~/components/staff/AddUserModal";
import { LogoutButton } from "~/components/projectSelection/LogoutButton";
import { EventsPanel } from "~/components/projectSelection/EventsPanel";
import { UsersPanel } from "~/components/projectSelection/UsersPanel";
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

// Cache côté client pour les utilisateurs
let clientUsersCache: User[] | null = null;
let clientUsersCacheTime = 0;
const CLIENT_USERS_CACHE_DURATION = 2 * 60 * 1000; // 2 minutes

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
  
  const serverData = await serverLoader();
  const now = Date.now();
  
  // Utiliser le cache pour les utilisateurs si disponible (déjà triés)
  if (clientUsersCache && (now - clientUsersCacheTime) < CLIENT_USERS_CACHE_DURATION) {
    return { ...serverData, users: clientUsersCache };
  }
  
  // Mettre en cache (déjà triés par le loader)
  clientUsersCache = serverData.users;
  clientUsersCacheTime = now;
  
  return serverData;
}

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "updateUser") {
    const userId = formData.get("userId");
    const updates = JSON.parse(formData.get("updates") as string);

    try {
      const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });

      return { success: response.ok };
    } catch (error) {
      console.error("Erreur lors de la mise à jour:", error);
      return { success: false, error: "Network error" };
    }
  }

  if (intent === "deleteUser") {
    const userId = formData.get("userId");

    try {
      const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
        method: "DELETE",
      });

      return { success: response.ok };
    } catch (error) {
      console.error("Erreur lors de la suppression:", error);
      return { success: false, error: "Network error" };
    }
  }

  if (intent === "deleteEvent") {
    const eventId = formData.get("eventId");

    try {
      const response = await fetch(`${API_BASE_URL}/events/${eventId}`, {
        method: "DELETE",
      });

      return { success: response.ok };
    } catch (error) {
      console.error("Erreur lors de la suppression:", error);
      return { success: false, error: "Network error" };
    }
  }

  return { success: false, error: "Unknown intent" };
}

export default function ProjectSelection({ loaderData }: any) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const fetcher = useFetcher();
  const revalidator = useRevalidator();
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
    if (selectedEvent) {
      // Sauvegarder l'événement sélectionné dans sessionStorage
      sessionStorage.setItem("selectedEventId", selectedEvent.id.toString());
      navigate(`/map?eventId=${selectedEvent.id}`);
    }
  };

  const handleAddEvent = () => {
    navigate("/projectSelection/events/new?step=1");
  };

  const handleEditEvent = () => {
    if (!selectedEvent) {
      toast.warning("Veuillez d'abord sélectionner un événement à modifier");
      return;
    }
    navigate(`/events/${selectedEvent.id}/edit`);
  };

  const handleDeleteEvent = async () => {
    if (!selectedEvent) {
      toast.warning("Veuillez d'abord sélectionner un événement à supprimer");
      return;
    }

    if (!(await toast.confirm(`Supprimer l'événement "${selectedEvent.title}" ?`))) {
      return;
    }

    const formData = new FormData();
    formData.append("intent", "deleteEvent");
    formData.append("eventId", selectedEvent.id.toString());

    fetcher.submit(formData, { method: "post" });
  };

  const handleLogout = () => {
    sessionStorage.removeItem("authenticated");
    navigate("/");
  };

  const handleUpdateUser = async (
    userId: number,
    updates: Partial<User>,
  ): Promise<void> => {
    const formData = new FormData();
    formData.append("intent", "updateUser");
    formData.append("userId", userId.toString());
    formData.append("updates", JSON.stringify(updates));

    fetcher.submit(formData, { method: "post" });
  };

  const handleDeleteUser = (userId: number) => {
    const formData = new FormData();
    formData.append("intent", "deleteUser");
    formData.append("userId", userId.toString());

    fetcher.submit(formData, { method: "post" });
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
            revalidator.revalidate();
          }}
        />
      )}

      <Outlet />
    </div>
  );
}
