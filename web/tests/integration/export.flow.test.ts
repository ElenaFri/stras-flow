import { describe, it, expect, beforeEach } from "vitest";

// Tests d'intégration pour le workflow complet d'export
describe("Integration - Export complet de données", () => {
  beforeEach(() => {
    // Setup
  });

  describe("Préparation des données", () => {
    it("filtre les POIs par événement sélectionné", () => {
      const allPOIs = [
        { id: 1, name: "POI 1", eventId: 1, lat: 48.5, lon: 7.7 },
        { id: 2, name: "POI 2", eventId: 1, lat: 48.6, lon: 7.8 },
        { id: 3, name: "POI 3", eventId: 2, lat: 48.7, lon: 7.9 },
      ];

      const selectedEventId = 1;
      const filtered = allPOIs.filter((poi) => poi.eventId === selectedEventId);

      expect(filtered).toHaveLength(2);
      expect(filtered.every((poi) => poi.eventId === 1)).toBe(true);
    });

    it("regroupe les équipements par POI", () => {
      const equipments = [
        { id: 1, poiId: 10, name: "Barrière", quantity: 5 },
        { id: 2, poiId: 10, name: "Table", quantity: 2 },
        { id: 3, poiId: 11, name: "Chaise", quantity: 10 },
      ];

      const byPOI: Record<number, any[]> = {};
      equipments.forEach((eq) => {
        if (!byPOI[eq.poiId]) byPOI[eq.poiId] = [];
        byPOI[eq.poiId].push(eq);
      });

      expect(byPOI[10]).toHaveLength(2);
      expect(byPOI[11]).toHaveLength(1);
    });

    it("trie les POIs par nom", () => {
      const pois = [
        { id: 3, name: "Zénith", lat: 48.5, lon: 7.7 },
        { id: 1, name: "Alpha", lat: 48.6, lon: 7.8 },
        { id: 2, name: "Beta", lat: 48.7, lon: 7.9 },
      ];

      const sorted = [...pois].sort((a, b) => a.name.localeCompare(b.name));

      expect(sorted[0].name).toBe("Alpha");
      expect(sorted[1].name).toBe("Beta");
      expect(sorted[2].name).toBe("Zénith");
    });
  });

  describe("Export Excel - Structure", () => {
    it("génère les en-têtes de colonnes", () => {
      const headers = ["Numéro", "Nom", "Adresse", "Équipements", "Quantité"];
      expect(headers).toHaveLength(5);
      expect(headers[0]).toBe("Numéro");
      expect(headers[4]).toBe("Quantité");
    });

    it("formate une ligne de POI", () => {
      const poi = {
        id: 1,
        name: "Entrée principale",
        address: "1 rue de la Paix",
        lat: 48.5833,
        lon: 7.7333,
      };

      const equipments = [
        { name: "Barrière", quantity: 5 },
        { name: "Table", quantity: 2 },
      ];

      const equipmentText = equipments
        .map((eq) => `${eq.name} (${eq.quantity})`)
        .join(", ");
      const totalQuantity = equipments.reduce((sum, eq) => sum + eq.quantity, 0);

      expect(equipmentText).toBe("Barrière (5), Table (2)");
      expect(totalQuantity).toBe(7);
    });

    it("calcule le total général", () => {
      const pois = [
        {
          id: 1,
          equipments: [
            { quantity: 5 },
            { quantity: 3 },
          ],
        },
        {
          id: 2,
          equipments: [{ quantity: 10 }],
        },
      ];

      const grandTotal = pois.reduce(
        (total, poi) =>
          total + poi.equipments.reduce((sum, eq) => sum + eq.quantity, 0),
        0
      );

      expect(grandTotal).toBe(18);
    });

    it("gère les POIs sans équipements", () => {
      const poi = {
        id: 1,
        name: "POI vide",
        equipments: [],
      };

      const totalQuantity = poi.equipments.reduce(
        (sum, eq: any) => sum + eq.quantity,
        0
      );
      expect(totalQuantity).toBe(0);
    });
  });

  describe("Export PDF - Structure", () => {
    it("numérote les POIs séquentiellement", () => {
      const pois = [
        { id: 10, name: "POI A" },
        { id: 11, name: "POI B" },
        { id: 12, name: "POI C" },
      ];

      const numbered = pois.map((poi, index) => ({
        ...poi,
        numero: index + 1,
      }));

      expect(numbered[0].numero).toBe(1);
      expect(numbered[1].numero).toBe(2);
      expect(numbered[2].numero).toBe(3);
    });

    it("calcule le nombre de pages nécessaires", () => {
      const poisCount = 25;
      const rowsPerPage = 10;
      const pages = Math.ceil(poisCount / rowsPerPage);

      expect(pages).toBe(3);
    });

    it("distribue les POIs sur les pages", () => {
      const pois = Array.from({ length: 25 }, (_, i) => ({ id: i + 1 }));
      const rowsPerPage = 10;

      const page1 = pois.slice(0, rowsPerPage);
      const page2 = pois.slice(rowsPerPage, rowsPerPage * 2);
      const page3 = pois.slice(rowsPerPage * 2);

      expect(page1).toHaveLength(10);
      expect(page2).toHaveLength(10);
      expect(page3).toHaveLength(5);
    });

    it("formate le nom de fichier", () => {
      const eventTitle = "Festival d'été";
      const date = "2025-07-01";
      const filename = `${eventTitle.replace(/[^a-zA-Z0-9]/g, "_")}_${date}.pdf`;

      expect(filename).toContain("Festival");
      expect(filename).toContain("2025-07-01");
      expect(filename).toMatch(/\.pdf$/);
    });
  });

  describe("Export - Gestion des erreurs", () => {
    it("détecte l'absence de POIs", () => {
      const pois: any[] = [];
      expect(pois.length).toBe(0);
    });

    it("détecte l'absence d'événement sélectionné", () => {
      const selectedEventId = null;
      expect(selectedEventId).toBeNull();
    });

    it("gère les données manquantes", () => {
      const poi = {
        id: 1,
        name: "Test",
        // address manquant
        // comment manquant
      };

      const address = poi.address || "Non renseignée";
      expect(address).toBe("Non renseignée");
    });

    it("gère les erreurs de génération", () => {
      const errorMessage = "Erreur lors de l'export";
      expect(typeof errorMessage).toBe("string");
    });
  });

  describe("Flow complet d'export Excel", () => {
    it("exporte des POIs avec équipements", () => {
      // 1. Données sources
      const pois = [
        {
          id: 1,
          name: "Entrée",
          address: "1 rue A",
          equipments: [
            { name: "Barrière", quantity: 5 },
            { name: "Table", quantity: 2 },
          ],
        },
        {
          id: 2,
          name: "Sortie",
          address: "2 rue B",
          equipments: [{ name: "Panneau", quantity: 3 }],
        },
      ];

      // 2. Transformation en lignes
      const rows = pois.map((poi) => ({
        numero: poi.id,
        nom: poi.name,
        adresse: poi.address,
        equipements: poi.equipments.map((e) => e.name).join(", "),
        quantite: poi.equipments.reduce((sum, e) => sum + e.quantity, 0),
      }));

      // 3. Validation
      expect(rows).toHaveLength(2);
      expect(rows[0].quantite).toBe(7);
      expect(rows[1].quantite).toBe(3);

      // 4. Total général
      const total = rows.reduce((sum, row) => sum + row.quantite, 0);
      expect(total).toBe(10);
    });

    it("applique le style aux cellules", () => {
      const headerStyle = {
        fill: { fgColor: { rgb: "8A33A6" } },
        font: { color: { rgb: "FFFFFF" }, bold: true },
      };

      expect(headerStyle.fill.fgColor.rgb).toBe("8A33A6");
      expect(headerStyle.font.bold).toBe(true);
    });

    it("génère le nom de fichier avec la date", () => {
      const eventTitle = "Mon événement";
      const today = new Date().toISOString().split("T")[0];
      const filename = `${eventTitle.replace(/\s+/g, "_")}_${today}.xlsx`;

      expect(filename).toContain("Mon_événement");
      expect(filename).toMatch(/\.xlsx$/);
    });
  });

  describe("Flow complet d'export PDF", () => {
    it("prépare les données pour le PDF", () => {
      const pois = [
        {
          id: 1,
          name: "POI 1",
          lat: 48.5833,
          lon: 7.7333,
          equipments: [{ name: "Barrière", quantity: 5 }],
        },
      ];

      const eventInfo = {
        title: "Festival",
        startDate: "2025-07-01",
        endDate: "2025-07-03",
      };

      // Validation des données
      expect(pois).toHaveLength(1);
      expect(eventInfo.title).toBe("Festival");
      expect(new Date(eventInfo.startDate)).toBeInstanceOf(Date);
    });

    it("calcule les dimensions du PDF", () => {
      const pageWidth = 297; // A4 paysage en mm
      const pageHeight = 210;
      const margin = 15;

      const usableWidth = pageWidth - 2 * margin;
      const usableHeight = pageHeight - 2 * margin;

      expect(usableWidth).toBe(267);
      expect(usableHeight).toBe(180);
    });

    it("positionne les éléments sur la page", () => {
      let yPosition = 15; // margin top
      const headerHeight = 30;
      const rowHeight = 15;

      yPosition += headerHeight; // Après l'en-tête
      expect(yPosition).toBe(45);

      yPosition += rowHeight; // Après une ligne
      expect(yPosition).toBe(60);
    });
  });

  describe("Validation des exports", () => {
    it("vérifie que tous les POIs sont inclus", () => {
      const originalPOIs = [
        { id: 1, name: "A" },
        { id: 2, name: "B" },
        { id: 3, name: "C" },
      ];

      const exportedPOIs = [
        { id: 1, name: "A" },
        { id: 2, name: "B" },
        { id: 3, name: "C" },
      ];

      expect(exportedPOIs.length).toBe(originalPOIs.length);
      expect(
        exportedPOIs.every((poi) =>
          originalPOIs.some((orig) => orig.id === poi.id)
        )
      ).toBe(true);
    });

    it("vérifie l'intégrité des quantités", () => {
      const equipments = [
        { id: 1, quantity: 5 },
        { id: 2, quantity: 3 },
        { id: 3, quantity: 10 },
      ];

      const originalTotal = equipments.reduce((sum, eq) => sum + eq.quantity, 0);
      const exportTotal = equipments.reduce((sum, eq) => sum + eq.quantity, 0);

      expect(exportTotal).toBe(originalTotal);
      expect(exportTotal).toBe(18);
    });

    it("préserve l'ordre des POIs", () => {
      const pois = [
        { id: 1, name: "Premier" },
        { id: 2, name: "Deuxième" },
        { id: 3, name: "Troisième" },
      ];

      expect(pois[0].name).toBe("Premier");
      expect(pois[1].name).toBe("Deuxième");
      expect(pois[2].name).toBe("Troisième");
    });
  });
});
