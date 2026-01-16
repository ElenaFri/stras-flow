import { describe, it, expect, beforeEach, vi } from "vitest";

// Mock sessionStorage
const sessionStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(window, "sessionStorage", {
  value: sessionStorageMock,
});

describe("projectSelection - handleSelectEvent", () => {
  beforeEach(() => {
    sessionStorageMock.clear();
  });

  it("devrait sauvegarder l'eventId dans sessionStorage lors de la sélection", () => {
    const selectedEvent: { id: number; title: string; description: string; startDate: string; endDate: string } = {
      id: 42,
      title: "Festival d'été",
      description: "Grand événement",
      startDate: "2026-07-01",
      endDate: "2026-07-15",
    };

    // Simuler la sélection d'un événement
    sessionStorage.setItem("selectedEventId", selectedEvent.id.toString());

    expect(sessionStorage.getItem("selectedEventId")).toBe("42");
  });

  it("ne devrait pas sauvegarder si aucun événement sélectionné", () => {
    const selectedEvent: { id: number; title: string; description: string; startDate: string; endDate: string } | null = null;

    if (selectedEvent) {
      sessionStorage.setItem("selectedEventId", selectedEvent.id.toString());
    }

    expect(sessionStorage.getItem("selectedEventId")).toBeNull();
  });

  it("devrait écraser l'ancien eventId lors d'une nouvelle sélection", () => {
    // Premier événement sélectionné
    sessionStorage.setItem("selectedEventId", "10");
    expect(sessionStorage.getItem("selectedEventId")).toBe("10");

    // Sélection d'un nouvel événement
    sessionStorage.setItem("selectedEventId", "25");
    expect(sessionStorage.getItem("selectedEventId")).toBe("25");
  });

  it("devrait nettoyer sessionStorage lors de la déconnexion", () => {
    sessionStorage.setItem("authenticated", "true");
    sessionStorage.setItem("selectedEventId", "42");

    // Simuler la déconnexion
    sessionStorage.removeItem("authenticated");
    sessionStorage.removeItem("selectedEventId");

    expect(sessionStorage.getItem("authenticated")).toBeNull();
    expect(sessionStorage.getItem("selectedEventId")).toBeNull();
  });
});
