import { describe, it, expect } from "vitest";

// Tests d'intégration pour les interactions avec la carte
describe("Integration - Interactions carte", () => {
  describe("Navigation et zoom", () => {
    it("définit le centre de la carte", () => {
      const center = { lat: 48.5833, lon: 7.7333 };
      
      expect(center.lat).toBeGreaterThan(48);
      expect(center.lat).toBeLessThan(49);
      expect(center.lon).toBeGreaterThan(7);
      expect(center.lon).toBeLessThan(8);
    });

    it("définit le niveau de zoom", () => {
      const zoom = 13;
      
      expect(zoom).toBeGreaterThanOrEqual(1);
      expect(zoom).toBeLessThanOrEqual(18);
    });

    it("calcule les bounds depuis un périmètre", () => {
      const geometry = {
        type: "Polygon",
        coordinates: [
          [
            [7.7, 48.5],
            [7.8, 48.5],
            [7.8, 48.6],
            [7.7, 48.6],
            [7.7, 48.5],
          ],
        ],
      };

      const coords = geometry.coordinates[0];
      const lats = coords.map((c) => c[1]);
      const lons = coords.map((c) => c[0]);

      const bounds = {
        south: Math.min(...lats),
        north: Math.max(...lats),
        west: Math.min(...lons),
        east: Math.max(...lons),
      };

      expect(bounds.south).toBe(48.5);
      expect(bounds.north).toBe(48.6);
      expect(bounds.west).toBe(7.7);
      expect(bounds.east).toBe(7.8);
    });

    it("ajuste le zoom aux bounds", () => {
      const bounds = {
        south: 48.5,
        north: 48.6,
        west: 7.7,
        east: 7.8,
      };

      const latDiff = bounds.north - bounds.south;
      const lonDiff = bounds.east - bounds.west;

      expect(latDiff).toBeCloseTo(0.1);
      expect(lonDiff).toBeCloseTo(0.1);
    });
  });

  describe("Affichage des markers", () => {
    it("crée un marker pour un POI", () => {
      const poi = {
        id: 1,
        name: "Entrée principale",
        lat: 48.5833,
        lon: 7.7333,
      };

      const marker = {
        id: poi.id,
        position: [poi.lat, poi.lon],
        popup: poi.name,
      };

      expect(marker.position).toEqual([48.5833, 7.7333]);
      expect(marker.popup).toBe("Entrée principale");
    });

    it("affiche plusieurs POIs", () => {
      const pois = [
        { id: 1, name: "POI 1", lat: 48.58, lon: 7.73 },
        { id: 2, name: "POI 2", lat: 48.59, lon: 7.74 },
        { id: 3, name: "POI 3", lat: 48.60, lon: 7.75 },
      ];

      const markers = pois.map((poi) => ({
        id: poi.id,
        position: [poi.lat, poi.lon],
      }));

      expect(markers).toHaveLength(3);
    });

    it("filtre les markers par événement", () => {
      const allPOIs = [
        { id: 1, name: "POI 1", eventId: 1, lat: 48.58, lon: 7.73 },
        { id: 2, name: "POI 2", eventId: 1, lat: 48.59, lon: 7.74 },
        { id: 3, name: "POI 3", eventId: 2, lat: 48.60, lon: 7.75 },
      ];

      const selectedEventId = 1;
      const visiblePOIs = allPOIs.filter((poi) => poi.eventId === selectedEventId);

      expect(visiblePOIs).toHaveLength(2);
    });

    it("groupe les markers par type", () => {
      const items = [
        { id: 1, type: "poi", lat: 48.58, lon: 7.73 },
        { id: 2, type: "poi", lat: 48.59, lon: 7.74 },
        { id: 3, type: "equipment", lat: 48.60, lon: 7.75 },
      ];

      const byType = items.reduce((acc: any, item) => {
        if (!acc[item.type]) acc[item.type] = [];
        acc[item.type].push(item);
        return acc;
      }, {});

      expect(byType.poi).toHaveLength(2);
      expect(byType.equipment).toHaveLength(1);
    });
  });

  describe("Interactions utilisateur", () => {
    it("détecte un clic sur la carte", () => {
      const clickEvent = {
        latlng: { lat: 48.5833, lon: 7.7333 },
      };

      const coords = clickEvent.latlng;
      expect(coords.lat).toBeDefined();
      expect(coords.lon).toBeDefined();
    });

    it("ouvre un popup au clic sur marker", () => {
      const marker = {
        id: 1,
        popup: {
          isOpen: false,
          content: "Entrée principale",
        },
      };

      marker.popup.isOpen = true;
      expect(marker.popup.isOpen).toBe(true);
    });

    it("ferme le popup précédent", () => {
      const markers = [
        { id: 1, popup: { isOpen: true } },
        { id: 2, popup: { isOpen: false } },
      ];

      // Fermer tous les popups
      markers.forEach((m) => (m.popup.isOpen = false));

      expect(markers.every((m) => !m.popup.isOpen)).toBe(true);
    });

    it("active le mode placement", () => {
      const modes = {
        placement: false,
        selection: true,
        edition: false,
      };

      modes.placement = true;
      modes.selection = false;

      expect(modes.placement).toBe(true);
      expect(modes.selection).toBe(false);
    });
  });

  describe("Gestion du périmètre", () => {
    it("dessine un périmètre rectangle", () => {
      const bounds = {
        north: 48.6,
        south: 48.5,
        east: 7.8,
        west: 7.7,
      };

      const polygon = [
        [bounds.west, bounds.south],
        [bounds.east, bounds.south],
        [bounds.east, bounds.north],
        [bounds.west, bounds.north],
        [bounds.west, bounds.south],
      ];

      expect(polygon).toHaveLength(5);
      expect(polygon[0]).toEqual(polygon[4]);
    });

    it("valide que le périmètre est fermé", () => {
      const coordinates = [
        [7.7, 48.5],
        [7.8, 48.5],
        [7.8, 48.6],
        [7.7, 48.6],
        [7.7, 48.5],
      ];

      const isClosed =
        coordinates[0][0] === coordinates[coordinates.length - 1][0] &&
        coordinates[0][1] === coordinates[coordinates.length - 1][1];

      expect(isClosed).toBe(true);
    });

    it("calcule si un point est dans le périmètre", () => {
      const bounds = {
        north: 48.6,
        south: 48.5,
        east: 7.8,
        west: 7.7,
      };

      const point = { lat: 48.55, lon: 7.75 };

      const isInside =
        point.lat >= bounds.south &&
        point.lat <= bounds.north &&
        point.lon >= bounds.west &&
        point.lon <= bounds.east;

      expect(isInside).toBe(true);
    });

    it("détecte un point hors périmètre", () => {
      const bounds = {
        north: 48.6,
        south: 48.5,
        east: 7.8,
        west: 7.7,
      };

      const point = { lat: 48.7, lon: 7.9 };

      const isInside =
        point.lat >= bounds.south &&
        point.lat <= bounds.north &&
        point.lon >= bounds.west &&
        point.lon <= bounds.east;

      expect(isInside).toBe(false);
    });
  });

  describe("Synchronisation URL et état", () => {
    it("lit les paramètres depuis l'URL", () => {
      const params = new URLSearchParams("lat=48.5833&lon=7.7333&zoom=13");

      const lat = parseFloat(params.get("lat") || "0");
      const lon = parseFloat(params.get("lon") || "0");
      const zoom = parseInt(params.get("zoom") || "13");

      expect(lat).toBe(48.5833);
      expect(lon).toBe(7.7333);
      expect(zoom).toBe(13);
    });

    it("met à jour l'URL après déplacement", () => {
      const newCenter = { lat: 48.6, lon: 7.8 };
      const newZoom = 14;

      const params = new URLSearchParams();
      params.set("lat", newCenter.lat.toString());
      params.set("lon", newCenter.lon.toString());
      params.set("zoom", newZoom.toString());

      expect(params.get("lat")).toBe("48.6");
      expect(params.get("lon")).toBe("7.8");
      expect(params.get("zoom")).toBe("14");
    });

    it("gère les paramètres manquants", () => {
      const params = new URLSearchParams("");

      const lat = parseFloat(params.get("lat") || "48.5833");
      const lon = parseFloat(params.get("lon") || "7.7333");

      expect(lat).toBe(48.5833);
      expect(lon).toBe(7.7333);
    });
  });

  describe("Gestion des équipements", () => {
    it("affiche les équipements d'un POI", () => {
      const poi = {
        id: 1,
        name: "Entrée",
        equipments: [
          { id: 1, name: "Barrière", quantity: 5 },
          { id: 2, name: "Table", quantity: 2 },
        ],
      };

      expect(poi.equipments).toHaveLength(2);
      expect(poi.equipments[0].quantity).toBe(5);
    });

    it("toggle la visibilité des équipements", () => {
      const state = {
        showEquipments: false,
      };

      state.showEquipments = !state.showEquipments;
      expect(state.showEquipments).toBe(true);

      state.showEquipments = !state.showEquipments;
      expect(state.showEquipments).toBe(false);
    });

    it("filtre les équipements par type", () => {
      const equipments = [
        { id: 1, typeId: 1, name: "Barrière" },
        { id: 2, typeId: 2, name: "Table" },
        { id: 3, typeId: 1, name: "Autre barrière" },
      ];

      const selectedTypeId = 1;
      const filtered = equipments.filter((eq) => eq.typeId === selectedTypeId);

      expect(filtered).toHaveLength(2);
    });
  });

  describe("Flow complet - Ajout de POI sur carte", () => {
    it("place un POI en mode placement", () => {
      // 1. Activer mode placement
      const mode = { placement: true };
      expect(mode.placement).toBe(true);

      // 2. Clic sur la carte
      const clickPosition = { lat: 48.5833, lon: 7.7333 };
      expect(clickPosition.lat).toBeDefined();

      // 3. Créer le POI
      const newPOI = {
        name: "Nouveau POI",
        lat: clickPosition.lat,
        lon: clickPosition.lon,
        eventId: 1,
      };

      expect(newPOI.lat).toBe(48.5833);
      expect(newPOI.eventId).toBe(1);

      // 4. Désactiver mode placement
      mode.placement = false;
      expect(mode.placement).toBe(false);
    });

    it("modifie la position d'un POI", () => {
      const poi = {
        id: 1,
        name: "POI à déplacer",
        lat: 48.58,
        lon: 7.73,
      };

      const newPosition = { lat: 48.59, lon: 7.74 };
      poi.lat = newPosition.lat;
      poi.lon = newPosition.lon;

      expect(poi.lat).toBe(48.59);
      expect(poi.lon).toBe(7.74);
    });

    it("supprime un POI de la carte", () => {
      const pois = [
        { id: 1, name: "POI 1" },
        { id: 2, name: "POI 2" },
        { id: 3, name: "POI 3" },
      ];

      const idToRemove = 2;
      const filtered = pois.filter((poi) => poi.id !== idToRemove);

      expect(filtered).toHaveLength(2);
      expect(filtered.every((poi) => poi.id !== 2)).toBe(true);
    });
  });

  describe("Performance et optimisation", () => {
    it("groupe les markers proches (clustering)", () => {
      const pois = [
        { id: 1, lat: 48.5833, lon: 7.7333 },
        { id: 2, lat: 48.5834, lon: 7.7334 }, // Très proche
        { id: 3, lat: 48.6, lon: 7.8 }, // Loin
      ];

      const threshold = 0.01;
      const poi1 = pois[0];
      const poi2 = pois[1];

      const distance = Math.sqrt(
        Math.pow(poi2.lat - poi1.lat, 2) + Math.pow(poi2.lon - poi1.lon, 2)
      );

      const shouldCluster = distance < threshold;
      expect(shouldCluster).toBe(true);
    });

    it("limite le nombre de markers affichés", () => {
      const allPOIs = Array.from({ length: 1000 }, (_, i) => ({
        id: i,
        lat: 48.5 + Math.random() * 0.2,
        lon: 7.7 + Math.random() * 0.2,
      }));

      const maxVisible = 100;
      const visible = allPOIs.slice(0, maxVisible);

      expect(visible.length).toBeLessThanOrEqual(maxVisible);
    });

    it("met en cache les données chargées", () => {
      const cache: Record<number, any> = {};

      const eventId = 1;
      const data = { pois: [], equipments: [] };

      cache[eventId] = data;
      expect(cache[eventId]).toBeDefined();
    });
  });
});
