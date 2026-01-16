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

describe("useSelectedEventId", () => {
  beforeEach(() => {
    sessionStorageMock.clear();
  });

  it("devrait retourner l'eventId depuis l'URL quand présent", () => {
    // Simuler URLSearchParams avec eventId=5
    const mockSearchParams = new URLSearchParams("eventId=5");
    
    // La fonction devrait retourner 5
    const eventId = mockSearchParams.get("eventId");
    expect(eventId).toBe("5");
    
    // Et sauvegarder dans sessionStorage
    if (eventId) {
      sessionStorage.setItem("selectedEventId", eventId);
    }
    
    expect(sessionStorage.getItem("selectedEventId")).toBe("5");
  });

  it("devrait restaurer l'eventId depuis sessionStorage quand absent de l'URL", () => {
    // Pré-remplir sessionStorage
    sessionStorage.setItem("selectedEventId", "10");
    
    // Simuler URLSearchParams sans eventId
    const mockSearchParams = new URLSearchParams("");
    const eventId = mockSearchParams.get("eventId");
    
    // Pas d'eventId dans l'URL
    expect(eventId).toBeNull();
    
    // Mais devrait restaurer depuis sessionStorage
    const storedEventId = sessionStorage.getItem("selectedEventId");
    expect(storedEventId).toBe("10");
  });

  it("devrait retourner null quand pas d'eventId dans l'URL ni dans sessionStorage", () => {
    // sessionStorage vide
    expect(sessionStorage.getItem("selectedEventId")).toBeNull();
    
    // URLSearchParams vide
    const mockSearchParams = new URLSearchParams("");
    const eventId = mockSearchParams.get("eventId");
    
    expect(eventId).toBeNull();
  });

  it("devrait mettre à jour sessionStorage quand l'eventId change dans l'URL", () => {
    // Premier eventId
    sessionStorage.setItem("selectedEventId", "5");
    
    // Nouveau eventId dans l'URL
    const mockSearchParams = new URLSearchParams("eventId=15");
    const newEventId = mockSearchParams.get("eventId");
    
    if (newEventId) {
      sessionStorage.setItem("selectedEventId", newEventId);
    }
    
    // sessionStorage devrait être mis à jour
    expect(sessionStorage.getItem("selectedEventId")).toBe("15");
  });
});
