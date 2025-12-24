// Actions liées aux équipements sur la carte

import type { BackendEquipment } from "../types";

interface CreateEquipmentParams {
  typeId: number;
  poiId: number;
  elements: number;
  elementLength: number | null;
  lat: number;
  lon: number;
}

/**
 * Créer un équipement via l'API
 */
export async function createEquipment(
  params: CreateEquipmentParams,
): Promise<BackendEquipment> {
  const response = await fetch(`http://localhost:4000/api/equipments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Erreur API: ${response.status} - ${errorText}`);
  }

  return response.json();
}
