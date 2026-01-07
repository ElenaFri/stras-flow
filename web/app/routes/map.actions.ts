import { redirect } from "react-router";
import { API_BASE_URL } from "~/components/map/constants";
import type { Route } from "./+types/map";

/**
 * Gère l'action de recherche
 */
export async function handleSearchAction(
  formData: FormData,
  url: URL,
): Promise<Response> {
  const searchTerm = formData.get("search") as string;
  url.searchParams.set("search", searchTerm);
  url.searchParams.set("searchTrigger", Date.now().toString());
  return redirect(url.pathname + url.search);
}

/**
 * Gère la suppression d'un événement
 */
export async function handleDeleteEventAction(
  formData: FormData,
  url: URL,
): Promise<Response> {
  const eventId = formData.get("eventId");
  if (!eventId) {
    throw new Error("ID d'événement manquant");
  }

  const response = await fetch(`${API_BASE_URL}/events/${eventId}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error("Erreur lors de la suppression de l'événement");
  }

  const currentEventId = url.searchParams.get("eventId");
  if (currentEventId === eventId) {
    return redirect("/map");
  }
  return redirect(url.pathname + url.search);
}

/**
 * Gère l'extension de géométrie
 */
export async function handleExpandGeometryAction(
  formData: FormData,
  url: URL,
): Promise<Response> {
  const eventId = formData.get("eventId");
  const pointLng = parseFloat(formData.get("pointLng") as string);
  const pointLat = parseFloat(formData.get("pointLat") as string);

  if (!eventId || isNaN(pointLng) || isNaN(pointLat)) {
    throw new Error("Données invalides pour l'extension de géométrie");
  }

  const eventResponse = await fetch(`${API_BASE_URL}/events/${eventId}`);
  if (!eventResponse.ok) {
    throw new Error("Événement non trouvé");
  }
  const event = await eventResponse.json();

  if (!event.geometries || event.geometries.length === 0) {
    throw new Error("L'événement n'a pas de géométrie à étendre");
  }

  const geometry = event.geometries[0];
  if (
    geometry.coordinates.type === "Polygon" &&
    geometry.coordinates.coordinates[0]
  ) {
    const coords = [...geometry.coordinates.coordinates[0]];
    coords.pop();

    const centroidLng =
      coords.reduce((sum, c) => sum + c[0], 0) / coords.length;
    const centroidLat =
      coords.reduce((sum, c) => sum + c[1], 0) / coords.length;

    const pointsWithAngles = coords.map(([lng, lat]) => ({
      lng,
      lat,
      angle: Math.atan2(lat - centroidLat, lng - centroidLng),
    }));

    const newAngle = Math.atan2(pointLat - centroidLat, pointLng - centroidLng);
    pointsWithAngles.push({ lng: pointLng, lat: pointLat, angle: newAngle });

    pointsWithAngles.sort((a, b) => a.angle - b.angle);

    const sortedCoords = pointsWithAngles.map((p) => [p.lng, p.lat]);
    sortedCoords.push(sortedCoords[0]);

    const updatedData = {
      ...geometry.coordinates,
      coordinates: [sortedCoords],
    };

    const updateResponse = await fetch(
      `${API_BASE_URL}/geometries/${geometry.id}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coordinates: updatedData,
        }),
      },
    );

    if (!updateResponse.ok) {
      throw new Error("Erreur lors de la mise à jour de la géométrie");
    }
  }

  const params = new URLSearchParams(url.searchParams);
  params.set("mode", "placement");
  params.set("eventId", String(eventId));
  params.set("lat", String(pointLat));
  params.set("lon", String(pointLng));
  return redirect(`/map/poi/new?${params}`);
}

/**
 * Gère la création/placement d'équipement (avec ou sans géométrie)
 */
export async function handlePlaceEquipmentAction(
  formData: FormData,
  url: URL,
): Promise<Response> {
  const typeId = parseInt(formData.get("typeId") as string);
  const poiId = parseInt(formData.get("poiId") as string);
  const elements = parseInt(formData.get("elements") as string);
  const elementLength = formData.get("elementLength")
    ? parseFloat(formData.get("elementLength") as string)
    : null;
  const lat = parseFloat(formData.get("lat") as string);
  const lon = parseFloat(formData.get("lon") as string);
  const geometryStr = formData.get("geometry") as string;
  
  const geometry = geometryStr ? JSON.parse(geometryStr) : null;

  if (isNaN(elements) || elements < 1) {
    throw new Error("Le nombre d'éléments doit être au moins 1");
  }

  if (elements > 10000) {
    throw new Error("Le nombre d'éléments ne peut pas dépasser 10000");
  }

  if (isNaN(typeId) || isNaN(poiId) || isNaN(lat) || isNaN(lon)) {
    throw new Error("Paramètres invalides");
  }

  const poiResponse = await fetch(`${API_BASE_URL}/points/${poiId}`);
  const poi = poiResponse.ok ? await poiResponse.json() : null;

  const equipmentResponse = await fetch(`${API_BASE_URL}/equipments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      typeId,
      poiId,
      elements,
      elementLength,
      lat,
      lon,
      geometry,
    }),
  });

  if (!equipmentResponse.ok) {
    const errorText = await equipmentResponse.text();
    console.error("Erreur API equipments:", errorText);
    throw new Error(
      `Erreur lors de la création de l'équipement: ${equipmentResponse.status}`,
    );
  }

  const params = new URLSearchParams(url.searchParams);
  params.delete("poiId");
  params.delete("eqType");
  params.delete("eqElements");
  params.delete("eqLength");
  params.delete("mode");
  params.delete("eqAutoCalc");
  params.delete("eqSize");
  params.delete("eqWidth");
  // Préserver lat/lon/zoom pour éviter de recenter/dézoomer la carte
  
  // Ajouter les coordonnées du POI pour recentrer la carte
  if (poi) {
    params.set("poiLat", String(poi.lat));
    params.set("poiLon", String(poi.lon));
  }

  return redirect(`/map?${params}`);
}

/**
 * Gère la rotation d'un équipement
 */
export async function handleRotateEquipmentAction(
  formData: FormData,
  url: URL,
): Promise<Response> {
  const equipmentId = parseInt(formData.get("equipmentId") as string);
  const geometryStr = formData.get("geometry") as string;

  if (isNaN(equipmentId) || !geometryStr) {
    throw new Error("Paramètres invalides pour la rotation");
  }

  const geometry = JSON.parse(geometryStr);

  // Mettre à jour l'équipement avec la nouvelle géométrie
  const updateResponse = await fetch(
    `${API_BASE_URL}/equipments/${equipmentId}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        geometry,
      }),
    },
  );

  if (!updateResponse.ok) {
    const errorText = await updateResponse.text();
    console.error("Erreur API equipments:", errorText);
    throw new Error(
      `Erreur lors de la rotation de l'équipement: ${updateResponse.status}`,
    );
  }

  // Rester sur la page actuelle sans modifier le zoom/vue
  return redirect(url.pathname + url.search);
}

/**
 * Gère la mise à jour d'un équipement (après drag & drop)
 */
export async function handleUpdateEquipmentAction(
  formData: FormData,
  url: URL,
): Promise<Response> {
  const equipmentId = parseInt(formData.get("equipmentId") as string);
  const latStr = formData.get("lat") as string;
  const lonStr = formData.get("lon") as string;
  const geometryStr = formData.get("geometry") as string;

  if (isNaN(equipmentId)) {
    throw new Error("ID d'équipement invalide");
  }

  const updatePayload: any = {};
  if (latStr) updatePayload.lat = parseFloat(latStr);
  if (lonStr) updatePayload.lon = parseFloat(lonStr);
  if (geometryStr) updatePayload.geometry = JSON.parse(geometryStr);

  // Mettre à jour l'équipement
  const updateResponse = await fetch(
    `${API_BASE_URL}/equipments/${equipmentId}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updatePayload),
    },
  );

  if (!updateResponse.ok) {
    const errorText = await updateResponse.text();
    console.error("Erreur API equipments:", errorText);
    throw new Error(
      `Erreur lors de la mise à jour de l'équipement: ${updateResponse.status}`,
    );
  }

  // Rester sur la page actuelle
  return redirect(url.pathname + url.search);
}

/**
 * Gère la suppression d'un équipement
 */
export async function handleDeleteEquipmentAction(
  formData: FormData,
  url: URL,
): Promise<Response> {
  const equipmentId = formData.get("equipmentId");
  if (!equipmentId) {
    throw new Error("ID d'équipement manquant");
  }

  const response = await fetch(`${API_BASE_URL}/equipments/${equipmentId}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error("Erreur lors de la suppression de l'équipement");
  }

  return redirect(url.pathname + url.search);
}

/**
 * Router principal des actions
 */
export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get("intent");
  const url = new URL(request.url);

  if (intent === "search") {
    return handleSearchAction(formData, url);
  }

  if (intent === "delete-event") {
    return handleDeleteEventAction(formData, url);
  }

  if (intent === "expand-geometry") {
    return handleExpandGeometryAction(formData, url);
  }

  if (intent === "create-equipment" || intent === "place-equipment") {
    return handlePlaceEquipmentAction(formData, url);
  }

  if (intent === "rotate-equipment") {
    return handleRotateEquipmentAction(formData, url);
  }

  if (intent === "update-equipment") {
    return handleUpdateEquipmentAction(formData, url);
  }

  if (intent === "delete-equipment") {
    return handleDeleteEquipmentAction(formData, url);
  }

  if (intent === "map-click") {
    const lat = parseFloat(formData.get("lat") as string);
    const lon = parseFloat(formData.get("lon") as string);
    const params = new URLSearchParams(url.searchParams);
    params.set("lat", lat.toString());
    params.set("lon", lon.toString());
    return redirect(`/map/poi/new?${params}`);
  }

  if (intent === "generate-pdf") {
    const params = new URLSearchParams(url.searchParams);
    params.set("pdfGenerating", "true");
    return redirect(`/map?${params}`);
  }

  return null;
}
