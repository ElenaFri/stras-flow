import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { loader, clientLoader, action } from "~/routes/projectSelection";
import ProjectSelection from "~/routes/projectSelection";
import { mockToast } from "../testHelpers/toastHelpers";

const mockNavigate = vi.fn();
const mockSetSearchParams = vi.fn();
const mockFetcherSubmit = vi.fn();
const mockRevalidate = vi.fn();

// Mock dependencies
vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useLoaderData: vi.fn(() => ({
      events: [
        { id: 1, title: "Event 1", description: "Desc 1", startDate: "2024-01-01", endDate: "2024-01-02" },
        { id: 2, title: "Event 2", description: "Desc 2", startDate: "2024-02-01", endDate: "2024-02-02" },
      ],
      users: [
        { id: 1, firstName: "Alice", lastName: "Dupont", role: "admin" },
        { id: 2, firstName: "Bob", lastName: "Martin", role: "user" },
      ],
    })),
    useNavigate: vi.fn(() => mockNavigate),
    useSearchParams: vi.fn(() => [new URLSearchParams(""), mockSetSearchParams]),
    useFetcher: vi.fn(() => ({ submit: mockFetcherSubmit })),
    useRevalidator: vi.fn(() => ({ revalidate: mockRevalidate })),
    redirect: vi.fn((path: string) => {
      throw new Error(`Redirect to ${path}`);
    }),
    Outlet: () => <div data-testid="outlet" />,
  };
});

vi.mock("~/components/staff/AddUserModal", () => ({
  AddUserModal: ({ onClose, onSuccess }: any) => (
    <div data-testid="add-user-modal">
      <button onClick={onClose}>Close</button>
      <button onClick={onSuccess}>Success</button>
    </div>
  ),
}));

vi.mock("~/components/projectSelection/LogoutButton", () => ({
  LogoutButton: ({ onLogout }: any) => (
    <button data-testid="logout-button" onClick={onLogout}>Logout</button>
  ),
}));

vi.mock("~/components/projectSelection/EventsPanel", () => ({
  EventsPanel: ({ onSelectEvent, onAddEvent, onEditEvent, onDeleteEvent, onEventChange }: any) => (
    <div data-testid="events-panel">
      <button onClick={onSelectEvent}>Select Event</button>
      <button onClick={onAddEvent}>Add Event</button>
      <button onClick={onEditEvent}>Edit Event</button>
      <button onClick={onDeleteEvent}>Delete Event</button>
      <select onChange={onEventChange}>
        <option value="">Select...</option>
        <option value="1">Event 1</option>
      </select>
    </div>
  ),
}));

vi.mock("~/components/projectSelection/UsersPanel", () => ({
  UsersPanel: ({ onAddUser, onSelectUser, onStartEdit, onCancelEdit, onSaveUser, onDeleteUser }: any) => (
    <div data-testid="users-panel">
      <button onClick={onAddUser}>Add User</button>
      <button onClick={() => onSelectUser(1)}>Select User</button>
      <button onClick={() => onStartEdit(1)}>Edit User</button>
      <button onClick={onCancelEdit}>Cancel Edit</button>
      <button onClick={() => onSaveUser(1, { firstName: "Updated" })}>Save User</button>
      <button onClick={() => onDeleteUser(1)}>Delete User</button>
    </div>
  ),
}));

describe("projectSelection.tsx", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
    vi.stubGlobal("sessionStorage", {
      getItem: vi.fn().mockReturnValue(null),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    });
    vi.stubGlobal("confirm", vi.fn().mockReturnValue(true));
  });

  describe("loader", () => {
    it("should fetch events and users", async () => {
      const mockEvents = [{ id: 1, title: "Event 1" }];
      const mockUsers = [
        { id: 2, firstName: "Alice", lastName: "Dupont" },
        { id: 1, firstName: "Bob", lastName: "Martin" },
      ];

      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockEvents,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockUsers,
        });

      const result = await loader();

      expect(result.events).toEqual(mockEvents);
      // Vérifier que les utilisateurs sont triés alphabétiquement
      expect(result.users[0].lastName).toBe("Dupont");
      expect(result.users[1].lastName).toBe("Martin");
    });

    it("should return empty arrays if fetch fails", async () => {
      (global.fetch as any)
        .mockResolvedValueOnce({ ok: false })
        .mockResolvedValueOnce({ ok: false });

      const result = await loader();

      expect(result.events).toEqual([]);
      expect(result.users).toEqual([]);
    });
  });

  describe("clientLoader", () => {
    it("should redirect if not authenticated", async () => {
      const serverLoader = vi.fn();
      
      await expect(
        clientLoader({ serverLoader } as any)
      ).rejects.toThrow("Redirect to /");
    });

    it("should call serverLoader if authenticated", async () => {
      const sessionStorage = {
        getItem: vi.fn().mockReturnValue("true"),
      };
      vi.stubGlobal("sessionStorage", sessionStorage);

      const mockData = { events: [], users: [] };
      const serverLoader = vi.fn().mockResolvedValue(mockData);

      const result = await clientLoader({ serverLoader } as any);

      expect(serverLoader).toHaveBeenCalled();
      expect(result).toEqual(mockData);
    });
  });

  describe("action - updateUser", () => {
    it("should update user successfully", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
      });

      const formData = new FormData();
      formData.append("intent", "updateUser");
      formData.append("userId", "1");
      formData.append("updates", JSON.stringify({ firstName: "Updated" }));

      const request = { formData: async () => formData };

      const result = await action({ request } as any);

      expect(result).toEqual({ success: true });
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/users/1"),
        expect.objectContaining({ method: "PUT" })
      );
    });

    it("should return false on update error", async () => {
      (global.fetch as any).mockRejectedValueOnce(new Error("Network error"));

      const formData = new FormData();
      formData.append("intent", "updateUser");
      formData.append("userId", "1");
      formData.append("updates", JSON.stringify({}));

      const result = await action({ request: { formData: async () => formData } } as any);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Network error");
    });
  });

  describe("action - deleteUser", () => {
    it("should delete user successfully", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
      });

      const formData = new FormData();
      formData.append("intent", "deleteUser");
      formData.append("userId", "1");

      const result = await action({ request: { formData: async () => formData } } as any);

      expect(result).toEqual({ success: true });
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/users/1"),
        expect.objectContaining({ method: "DELETE" })
      );
    });

    it("should handle delete error", async () => {
      (global.fetch as any).mockRejectedValueOnce(new Error("Network error"));

      const formData = new FormData();
      formData.append("intent", "deleteUser");
      formData.append("userId", "1");

      const result = await action({ request: { formData: async () => formData } } as any);

      expect(result.success).toBe(false);
    });
  });

  describe("action - deleteEvent", () => {
    it("should delete event successfully", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
      });

      const formData = new FormData();
      formData.append("intent", "deleteEvent");
      formData.append("eventId", "1");

      const result = await action({ request: { formData: async () => formData } } as any);

      expect(result).toEqual({ success: true });
    });

    it("should handle unknown intent", async () => {
      const formData = new FormData();
      formData.append("intent", "unknown");

      const result = await action({ request: { formData: async () => formData } } as any);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Unknown intent");
    });
  });

  describe("Component", () => {
    it("should render events and users panels", () => {
      render(<ProjectSelection loaderData={{ events: [], users: [] }} />);
      
      expect(screen.getByTestId("events-panel")).toBeInTheDocument();
      expect(screen.getByTestId("users-panel")).toBeInTheDocument();
    });

    it("should handle logout", () => {
      render(<ProjectSelection loaderData={{ events: [], users: [] }} />);
      
      fireEvent.click(screen.getByTestId("logout-button"));

      expect(sessionStorage.removeItem).toHaveBeenCalledWith("authenticated");
      expect(mockNavigate).toHaveBeenCalledWith("/");
    });

    it("should navigate to add event", () => {
      render(<ProjectSelection loaderData={{ events: [], users: [] }} />);
      
      fireEvent.click(screen.getByText("Add Event"));

      expect(mockNavigate).toHaveBeenCalledWith("/projectSelection/events/new?step=1");
    });

    it("should show alert if no event selected when editing", () => {
      const { toastSpy, cleanup } = mockToast();
      render(<ProjectSelection loaderData={{ events: [], users: [] }} />);
      
      fireEvent.click(screen.getByText("Edit Event"));

      expect(toastSpy).toHaveBeenCalledWith("Veuillez d'abord sélectionner un événement à modifier", "warning");
      
      cleanup();
    });

    it("should handle event selection", () => {
      render(<ProjectSelection loaderData={{ events: [], users: [] }} />);
      
      const select = screen.getByRole("combobox");
      fireEvent.change(select, { target: { value: "1" } });

      expect(mockSetSearchParams).toHaveBeenCalled();
    });
  });
});
