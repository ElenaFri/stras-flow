import { API_BASE_URL } from "~/components/map/constants";
import type { User } from "~/components/staff/UserListItem";

/**
 * Gère la mise à jour d'un utilisateur
 */
export async function updateUser(
  userId: number,
  updates: Partial<User>,
): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });

    return response.ok;
  } catch (error) {
    console.error("Erreur lors de la mise à jour:", error);
    return false;
  }
}

/**
 * Gère la suppression d'un utilisateur
 */
export async function deleteUser(userId: number): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
      method: "DELETE",
    });

    return response.ok;
  } catch (error) {
    console.error("Erreur lors de la suppression:", error);
    return false;
  }
}

/**
 * Gère la suppression d'un événement
 */
export async function deleteEvent(eventId: number): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/events/${eventId}`, {
      method: "DELETE",
    });

    return response.ok;
  } catch (error) {
    console.error("Erreur lors de la suppression:", error);
    return false;
  }
}
