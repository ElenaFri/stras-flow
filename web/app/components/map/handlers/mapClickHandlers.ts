import { isPointInGeometries } from "../utils/geometry";
import { createEquipment } from "../services/equipmentService";

export interface MapClickHandlerOptions {
  searchParams: URLSearchParams;
  selectedEventId?: number | null;
  eventPerimeters?: Array<{ coordinates?: any; name?: string; color?: string; eventId: number }>;
  navigate: (path: string, options?: any) => void;
  revalidate: () => void;
}

/**
 * Crée un gestionnaire de clics sur la carte
 */
export function createMapClickHandler({
  searchParams,
  selectedEventId,
  eventPerimeters,
  navigate,
  revalidate,
}: MapClickHandlerOptions) {
  return (e: any) => {
    const mode = searchParams.get("mode");

    // Mode placement équipement
    if (mode === "equipmentPlacement") {
      handleEquipmentPlacement(e, searchParams, navigate, revalidate);
      return;
    }

    // Mode placement POI
    if (mode === "placement") {
      handlePOIPlacement(
        e,
        searchParams,
        selectedEventId,
        eventPerimeters,
        navigate,
      );
    }
  };
}

/**
 * Gère le placement d'équipement
 */
async function handleEquipmentPlacement(
  e: any,
  searchParams: URLSearchParams,
  navigate: (path: string, options?: any) => void,
  revalidate: () => void,
) {
  const typeId = searchParams.get("eqType");
  const elements = searchParams.get("eqElements");
  const elementLength = searchParams.get("eqLength");
  const poiId = searchParams.get("poiId");

  if (!typeId || !elements || !poiId) {
    alert("Paramètres manquants pour placer l'équipement.");
    return;
  }

  try {
    await createEquipment({
      typeId: Number(typeId),
      poiId: Number(poiId),
      elements: Number(elements),
      elementLength: elementLength ? Number(elementLength) : null,
      lat: e.latlng.lat,
      lon: e.latlng.lng,
    });

    // Nettoyer les paramètres et naviguer
    const params = new URLSearchParams(searchParams);
    params.delete("poiId");
    params.delete("eqType");
    params.delete("eqElements");
    params.delete("eqLength");
    params.delete("mode");

    navigate(`/map?${params.toString()}`, { replace: true });
    revalidate();
  } catch (error) {
    alert(
      `Erreur lors de la création de l'équipement: ${error instanceof Error ? error.message : "Erreur inconnue"}`,
    );
  }
}

/**
 * Gère le placement de POI
 */
async function handlePOIPlacement(
  e: any,
  searchParams: URLSearchParams,
  selectedEventId?: number | null,
  eventPerimeters?: Array<{ coordinates?: any; name?: string; color?: string; eventId: number }>,
  navigate?: (path: string) => void,
) {
  const clickedPoint: [number, number] = [e.latlng.lng, e.latlng.lat];

  // Vérifier si un événement est sélectionné
  if (!selectedEventId) {
    alert(
      "Veuillez sélectionner un projet avant de placer un point d'intérêt.",
    );
    return;
  }

  // Vérifier si le point est dans le périmètre du projet
  if (!eventPerimeters || eventPerimeters.length === 0) {
    alert("Le projet sélectionné n'a pas de périmètre défini.");
    return;
  }

  const isInside = isPointInGeometries(clickedPoint, eventPerimeters);

  // Si le point est hors du périmètre, agrandir automatiquement la géométrie
  if (!isInside) {
    await expandGeometry(clickedPoint, selectedEventId, searchParams);
    return;
  }

  // Naviguer vers la route de création POI avec les coordonnées
  if (navigate) {
    const params = new URLSearchParams(searchParams);
    params.set("lat", e.latlng.lat.toString());
    params.set("lon", e.latlng.lng.toString());
    navigate(`/map/poi/new?${params.toString()}`);
  }
}

/**
 * Agrandit la géométrie du projet pour inclure un point
 */
async function expandGeometry(
  clickedPoint: [number, number],
  selectedEventId: number,
  searchParams: URLSearchParams,
) {
  try {
    const params = new URLSearchParams(searchParams);
    const formData = new FormData();
    formData.append("intent", "expand-geometry");
    formData.append("eventId", String(selectedEventId));
    formData.append("pointLng", String(clickedPoint[0]));
    formData.append("pointLat", String(clickedPoint[1]));

    const response = await fetch(`/map?${params.toString()}`, {
      method: "POST",
      body: formData,
    });

    if (response.ok && response.redirected) {
      window.location.href = response.url;
    } else {
      window.location.reload();
    }
  } catch (error) {
    console.error("Erreur expand-geometry:", error);
    alert("Erreur lors de l'extension de la géométrie");
  }
}
