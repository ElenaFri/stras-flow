import { describe, it, expect, vi, beforeEach } from "vitest";
import { loader } from "~/routes/projectSelection";

// Mock API_BASE_URL
vi.mock("~/components/map/constants", () => ({
  API_BASE_URL: "http://test-api",
}));

describe("projectSelection - loader", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  describe("Chargement des données", () => {
    it("charge les événements et utilisateurs", async () => {
      const mockEvents = [
        { id: 1, title: "Event 1", description: "Desc 1", startDate: "2025-01-01", endDate: "2025-01-05" },
        { id: 2, title: "Event 2", description: "Desc 2", startDate: "2025-02-01", endDate: "2025-02-05" },
      ];

      const mockUsers = [
        { id: 1, firstName: "Jean", lastName: "Dupont", email: "jean@test.com" },
        { id: 2, firstName: "Marie", lastName: "Martin", email: "marie@test.com" },
      ];

      (global.fetch as any).mockImplementation((url: string) => {
        if (url.includes("/events")) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve(mockEvents),
          });
        }
        if (url.includes("/users")) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve(mockUsers),
          });
        }
      });

      const result = await loader();

      expect(result.events).toEqual(mockEvents);
      expect(result.users).toHaveLength(2);
    });

    it("appelle les deux endpoints en parallèle", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve([]),
      });

      global.fetch = mockFetch;

      await loader();

      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(mockFetch).toHaveBeenCalledWith("http://test-api/events");
      expect(mockFetch).toHaveBeenCalledWith("http://test-api/users");
    });

    it("gère les erreurs de chargement des événements", async () => {
      (global.fetch as any).mockImplementation((url: string) => {
        if (url.includes("/events")) {
          return Promise.resolve({ ok: false });
        }
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve([]),
        });
      });

      const result = await loader();

      expect(result.events).toEqual([]);
    });

    it("gère les erreurs de chargement des utilisateurs", async () => {
      (global.fetch as any).mockImplementation((url: string) => {
        if (url.includes("/users")) {
          return Promise.resolve({ ok: false });
        }
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve([]),
        });
      });

      const result = await loader();

      expect(result.users).toEqual([]);
    });
  });

  describe("Tri des utilisateurs", () => {
    it("trie les utilisateurs par nom de famille", async () => {
      const mockUsers = [
        { id: 1, firstName: "Marie", lastName: "Zorro", email: "marie@test.com" },
        { id: 2, firstName: "Jean", lastName: "Dupont", email: "jean@test.com" },
        { id: 3, firstName: "Paul", lastName: "Martin", email: "paul@test.com" },
      ];

      (global.fetch as any).mockImplementation((url: string) => {
        if (url.includes("/events")) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve([]),
          });
        }
        if (url.includes("/users")) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve(mockUsers),
          });
        }
      });

      const result = await loader();

      expect(result.users[0].lastName).toBe("Dupont");
      expect(result.users[1].lastName).toBe("Martin");
      expect(result.users[2].lastName).toBe("Zorro");
    });

    it("trie par prénom si même nom de famille", async () => {
      const mockUsers = [
        { id: 1, firstName: "Zoé", lastName: "Dupont", email: "zoe@test.com" },
        { id: 2, firstName: "Alice", lastName: "Dupont", email: "alice@test.com" },
        { id: 3, firstName: "Marie", lastName: "Dupont", email: "marie@test.com" },
      ];

      (global.fetch as any).mockImplementation((url: string) => {
        if (url.includes("/events")) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve([]),
          });
        }
        if (url.includes("/users")) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve(mockUsers),
          });
        }
      });

      const result = await loader();

      expect(result.users[0].firstName).toBe("Alice");
      expect(result.users[1].firstName).toBe("Marie");
      expect(result.users[2].firstName).toBe("Zoé");
    });

    it("gère le tri français avec accents", async () => {
      const mockUsers = [
        { id: 1, firstName: "Émile", lastName: "Évrard", email: "emile@test.com" },
        { id: 2, firstName: "André", lastName: "Albert", email: "andre@test.com" },
        { id: 3, firstName: "Élise", lastName: "Évrard", email: "elise@test.com" },
      ];

      (global.fetch as any).mockImplementation((url: string) => {
        if (url.includes("/events")) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve([]),
          });
        }
        if (url.includes("/users")) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve(mockUsers),
          });
        }
      });

      const result = await loader();

      expect(result.users[0].lastName).toBe("Albert");
      // Évrard avec différents prénoms
      expect(result.users[1].lastName).toBe("Évrard");
      expect(result.users[2].lastName).toBe("Évrard");
    });

    it("ne modifie pas le tableau si déjà trié", async () => {
      const mockUsers = [
        { id: 1, firstName: "Alice", lastName: "Dupont", email: "alice@test.com" },
        { id: 2, firstName: "Bob", lastName: "Martin", email: "bob@test.com" },
      ];

      (global.fetch as any).mockImplementation((url: string) => {
        if (url.includes("/events")) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve([]),
          });
        }
        if (url.includes("/users")) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve(mockUsers),
          });
        }
      });

      const result = await loader();

      expect(result.users[0].id).toBe(1);
      expect(result.users[1].id).toBe(2);
    });
  });

  describe("Gestion des cas limites", () => {
    it("gère une liste vide d'utilisateurs", async () => {
      (global.fetch as any).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve([]),
      });

      const result = await loader();

      expect(result.users).toEqual([]);
      expect(result.events).toEqual([]);
    });

    it("gère un utilisateur unique", async () => {
      const mockUsers = [
        { id: 1, firstName: "Jean", lastName: "Dupont", email: "jean@test.com" },
      ];

      (global.fetch as any).mockImplementation((url: string) => {
        if (url.includes("/events")) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve([]),
          });
        }
        if (url.includes("/users")) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve(mockUsers),
          });
        }
      });

      const result = await loader();

      expect(result.users).toHaveLength(1);
      expect(result.users[0].firstName).toBe("Jean");
    });

    it("gère de nombreux utilisateurs", async () => {
      const mockUsers = Array.from({ length: 100 }, (_, i) => ({
        id: i + 1,
        firstName: `User${i}`,
        lastName: `Last${i}`,
        email: `user${i}@test.com`,
      }));

      (global.fetch as any).mockImplementation((url: string) => {
        if (url.includes("/events")) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve([]),
          });
        }
        if (url.includes("/users")) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve(mockUsers),
          });
        }
      });

      const result = await loader();

      expect(result.users).toHaveLength(100);
      // Vérifier que le tri a été appliqué
      for (let i = 0; i < result.users.length - 1; i++) {
        const compare = result.users[i].lastName.localeCompare(result.users[i + 1].lastName);
        expect(compare).toBeLessThanOrEqual(0);
      }
    });
  });
});
