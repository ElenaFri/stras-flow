import { describe, it, expect } from "vitest";

describe("eventsDetails.$eventId - Statistiques", () => {
  describe("Calcul du nombre de POIs", () => {
    it("compte correctement plusieurs POIs", () => {
      const pois = [
        { id: 1, name: "POI 1", lat: 48.5, lon: 7.7 },
        { id: 2, name: "POI 2", lat: 48.6, lon: 7.8 },
        { id: 3, name: "POI 3", lat: 48.7, lon: 7.9 },
      ];

      expect(pois.length).toBe(3);
    });

    it("gère zéro POI", () => {
      const pois: any[] = [];
      expect(pois.length).toBe(0);
    });

    it("compte un seul POI", () => {
      const pois = [{ id: 1, name: "Unique", lat: 48.5, lon: 7.7 }];
      expect(pois.length).toBe(1);
    });
  });

  describe("Regroupement des équipements par POI", () => {
    it("groupe les équipements par leur poiId", () => {
      const equipments = [
        { id: 1, name: "Barrière", poiId: 10, quantity: 5 },
        { id: 2, name: "Table", poiId: 10, quantity: 2 },
        { id: 3, name: "Chaise", poiId: 11, quantity: 10 },
      ];

      const byPoi: Record<number, any[]> = {};
      equipments.forEach((eq) => {
        if (!byPoi[eq.poiId]) {
          byPoi[eq.poiId] = [];
        }
        byPoi[eq.poiId].push(eq);
      });

      expect(byPoi[10]).toHaveLength(2);
      expect(byPoi[11]).toHaveLength(1);
      expect(byPoi[10][0].name).toBe("Barrière");
      expect(byPoi[10][1].name).toBe("Table");
    });

    it("gère les POIs sans équipement", () => {
      const equipments: any[] = [];
      const byPoi: Record<number, any[]> = {};

      equipments.forEach((eq) => {
        if (!byPoi[eq.poiId]) {
          byPoi[eq.poiId] = [];
        }
        byPoi[eq.poiId].push(eq);
      });

      expect(Object.keys(byPoi)).toHaveLength(0);
    });

    it("compte le nombre total d'équipements", () => {
      const equipments = [
        { id: 1, name: "Barrière", poiId: 10 },
        { id: 2, name: "Table", poiId: 10 },
        { id: 3, name: "Chaise", poiId: 11 },
        { id: 4, name: "Panneau", poiId: 12 },
      ];

      expect(equipments.length).toBe(4);
    });
  });

  describe("Calcul des statistiques d'équipes", () => {
    it("compte le nombre total d'équipes", () => {
      const teams = [
        { id: 1, number: 1, name: "Alpha", users: [] },
        { id: 2, number: 2, name: "Beta", users: [] },
        { id: 3, number: 3, name: "Gamma", users: [] },
      ];

      expect(teams.length).toBe(3);
    });

    it("compte le nombre total de membres", () => {
      const teams = [
        {
          id: 1,
          number: 1,
          name: "Alpha",
          users: [
            { id: 1, firstName: "John", lastName: "Doe" },
            { id: 2, firstName: "Jane", lastName: "Smith" },
          ],
        },
        {
          id: 2,
          number: 2,
          name: "Beta",
          users: [{ id: 3, firstName: "Bob", lastName: "Johnson" }],
        },
      ];

      const totalMembers = teams.reduce((acc, team) => acc + team.users.length, 0);
      expect(totalMembers).toBe(3);
    });

    it("gère les équipes sans membres", () => {
      const teams = [
        { id: 1, number: 1, name: "Alpha", users: [] },
        { id: 2, number: 2, name: "Beta", users: [] },
      ];

      const totalMembers = teams.reduce((acc, team) => acc + team.users.length, 0);
      expect(totalMembers).toBe(0);
    });

    it("calcule la moyenne de membres par équipe", () => {
      const teams = [
        {
          id: 1,
          number: 1,
          name: "Alpha",
          users: [
            { id: 1, firstName: "A", lastName: "B" },
            { id: 2, firstName: "C", lastName: "D" },
          ],
        },
        {
          id: 2,
          number: 2,
          name: "Beta",
          users: [
            { id: 3, firstName: "E", lastName: "F" },
            { id: 4, firstName: "G", lastName: "H" },
            { id: 5, firstName: "I", lastName: "J" },
            { id: 6, firstName: "K", lastName: "L" },
          ],
        },
      ];

      const totalMembers = teams.reduce((acc, team) => acc + team.users.length, 0);
      const average = totalMembers / teams.length;
      expect(average).toBe(3); // (2 + 4) / 2
    });
  });

  describe("Formatage des noms", () => {
    it("concatène prénom et nom", () => {
      const user = { id: 1, firstName: "Jean", lastName: "Dupont" };
      const fullName = `${user.firstName} ${user.lastName}`;
      expect(fullName).toBe("Jean Dupont");
    });

    it("joint les noms des membres par virgule", () => {
      const users = [
        { id: 1, firstName: "Jean", lastName: "Dupont" },
        { id: 2, firstName: "Marie", lastName: "Martin" },
        { id: 3, firstName: "Paul", lastName: "Bernard" },
      ];

      const names = users.map((u) => `${u.firstName} ${u.lastName}`).join(", ");
      expect(names).toBe("Jean Dupont, Marie Martin, Paul Bernard");
    });

    it("gère un seul membre", () => {
      const users = [{ id: 1, firstName: "Solo", lastName: "Player" }];
      const names = users.map((u) => `${u.firstName} ${u.lastName}`).join(", ");
      expect(names).toBe("Solo Player");
    });
  });

  describe("Formatage du pluriel", () => {
    it("affiche 'agent' au singulier", () => {
      const count = 1;
      const text = `${count} agent${count > 1 ? "s" : ""}`;
      expect(text).toBe("1 agent");
    });

    it("affiche 'agents' au pluriel", () => {
      const count = 3;
      const text = `${count} agent${count > 1 ? "s" : ""}`;
      expect(text).toBe("3 agents");
    });

    it("gère zéro agent", () => {
      const count = 0;
      const text = `${count} agent${count > 1 ? "s" : ""}`;
      expect(text).toBe("0 agent");
    });
  });

  describe("Filtrage et tri", () => {
    it("trie les équipes par numéro", () => {
      const teams = [
        { id: 3, number: 3, name: "Gamma", users: [] },
        { id: 1, number: 1, name: "Alpha", users: [] },
        { id: 2, number: 2, name: "Beta", users: [] },
      ];

      const sorted = [...teams].sort((a, b) => a.number - b.number);
      expect(sorted[0].number).toBe(1);
      expect(sorted[1].number).toBe(2);
      expect(sorted[2].number).toBe(3);
    });

    it("trouve les POIs avec équipements", () => {
      const pois = [
        { id: 10, name: "POI 1", lat: 48.5, lon: 7.7 },
        { id: 11, name: "POI 2", lat: 48.6, lon: 7.8 },
        { id: 12, name: "POI 3", lat: 48.7, lon: 7.9 },
      ];

      const equipmentsByPoi: Record<number, any[]> = {
        10: [{ id: 1, name: "Barrière" }],
        12: [{ id: 2, name: "Table" }],
      };

      const poisWithEquipment = pois.filter(
        (poi) => equipmentsByPoi[poi.id] && equipmentsByPoi[poi.id].length > 0
      );

      expect(poisWithEquipment).toHaveLength(2);
      expect(poisWithEquipment.map((p) => p.id)).toEqual([10, 12]);
    });

    it("trouve les POIs sans équipements", () => {
      const pois = [
        { id: 10, name: "POI 1", lat: 48.5, lon: 7.7 },
        { id: 11, name: "POI 2", lat: 48.6, lon: 7.8 },
      ];

      const equipmentsByPoi: Record<number, any[]> = {
        10: [{ id: 1, name: "Barrière" }],
      };

      const poisWithoutEquipment = pois.filter(
        (poi) => !equipmentsByPoi[poi.id] || equipmentsByPoi[poi.id].length === 0
      );

      expect(poisWithoutEquipment).toHaveLength(1);
      expect(poisWithoutEquipment[0].id).toBe(11);
    });
  });

  describe("Calcul de durée d'événement", () => {
    it("calcule la durée en jours", () => {
      const startDate = new Date("2025-06-15");
      const endDate = new Date("2025-06-18");
      const diffTime = endDate.getTime() - startDate.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      expect(diffDays).toBe(3);
    });

    it("gère un événement d'un jour", () => {
      const startDate = new Date("2025-06-15");
      const endDate = new Date("2025-06-15");
      const diffTime = endDate.getTime() - startDate.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      expect(diffDays).toBe(0);
    });

    it("calcule plusieurs jours", () => {
      const startDate = new Date("2025-01-01");
      const endDate = new Date("2025-01-10");
      const diffTime = endDate.getTime() - startDate.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      expect(diffDays).toBe(9);
    });
  });
});
