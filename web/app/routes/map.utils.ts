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
 * Filtre les équipements par POI et types sélectionnés
 */
export function filterEquipmentsByPoisAndTypes(
  filteredPois: any[],
  equipments: any[],
  selectedTypeIds: number[],
): any[] {
  const filteredPoiIds = new Set(filteredPois.map((poi: any) => poi.id));
  return equipments.filter(
    (eq: any) =>
      filteredPoiIds.has(eq.poiId) && selectedTypeIds.includes(eq.typeId),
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
