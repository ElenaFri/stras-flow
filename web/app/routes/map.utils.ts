/**
 * Hook pour gérer l'état de l'événement sélectionné
 */
export function useSelectedEventId(
  searchParams: URLSearchParams,
): number | null {
  if (typeof window === "undefined") return null; // SSR safe

  const urlEventId = searchParams.get("eventId");
  if (urlEventId) {
    const eventId = Number(urlEventId);
    sessionStorage.setItem("selectedEventId", eventId.toString());
    return eventId;
  }

  // Si pas d'eventId dans l'URL, restaurer depuis sessionStorage
  const storedEventId = sessionStorage.getItem("selectedEventId");
  if (storedEventId) {
    return Number(storedEventId);
  }

  return null;
}

/**
 * Calcule les géométries de l'événement sélectionné (ou de tous si aucun sélectionné)
 */
export function getProjectGeometries(
  selectedEventId: number | null,
  events: any[],
): Array<{
  coordinates: any;
  name: string;
  color: string;
  type: string;
  eventId: number;
}> {
  // Si aucun événement sélectionné, afficher toutes les géométries
  if (!selectedEventId) {
    return events.flatMap((event: any) => {
      if (!event || !event.geometries) return [];

      return event.geometries.map((geom: any) => ({
        coordinates: geom.coordinates,
        name: geom.name,
        color: geom.color,
        type: geom.type,
        eventId: event.id,
      }));
    });
  }

  // Sinon, afficher uniquement les géométries de l'événement sélectionné
  const event = events.find((e: any) => e.id === selectedEventId);
  if (!event || !event.geometries) return [];

  return event.geometries.map((geom: any) => ({
    coordinates: geom.coordinates,
    name: geom.name,
    color: geom.color,
    type: geom.type,
    eventId: selectedEventId,
  }));
}

/**
 * Filtre les POI par événement sélectionné
 */
export function filterPoisByEvent(
  selectedEventId: number | null,
  pois: any[],
): any[] {
  if (!selectedEventId) return pois;

  return pois.filter((poi: any) => {
    return poi.eventId === selectedEventId;
  });
}

/**
 * Filtre les équipements par événement et types sélectionnés (indépendant des POI)
 */
export function filterEquipmentsByPoisAndTypes(
  filteredPois: any[],
  equipments: any[],
  selectedTypeIds: number[],
  selectedEventId?: number | null,
): any[] {
  return equipments.filter(
    (eq: any) => {
      // Vérifier que le type est sélectionné
      if (!selectedTypeIds.includes(eq.typeId)) {
        return false;
      }

      // Accepter l'équipement s'il est lié à l'événement sélectionné
      if (eq.eventId && eq.eventId === selectedEventId) {
        return true;
      }

      // Accepter aussi les équipements sans événement (permanents ou non planifiés)
      if (!eq.eventId) {
        return true;
      }

      return false;
    }
  );
}

/**
 * Transforme les types backend en types frontend
 */
export function mapEquipmentTypesToFrontend(equipmentTypes: any[]): any[] {
  return equipmentTypes.map((t: any) => ({
    value: t.name
      .toLowerCase()
      .replace(/\s+/g, "_")
      .replace(/['éèê]/g, "e"),
    label: t.name,
    backendId: t.id,
    backendName: t.name,
  }));
}
