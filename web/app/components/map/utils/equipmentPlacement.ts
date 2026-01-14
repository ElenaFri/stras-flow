/**
 * Utilitaires pour le placement interactif des équipements sur la carte
 */

import { toast } from "~/utils/toast";
import { checkBuildingCollision } from "./buildingCollision";
import { API_BASE_URL } from "../constants";

interface EquipmentPoint {
  lat: number;
  lon: number;
}

interface PlacementHandlers {
  onSubmit: (formData: FormData) => void;
  onCancel: () => void;
}

/**
 * Ajoute un point au dessin de l'équipement et met à jour la visualisation
 */
export async function addEquipmentPoint(
  map: any,
  existingPoints: EquipmentPoint[],
  newPoint: EquipmentPoint
): Promise<EquipmentPoint[]> {
  const L = await import("leaflet");
  const newPoints = [...existingPoints, newPoint];

  // Supprimer les marqueurs et polylignes temporaires existants
  map.eachLayer((layer: any) => {
    if (
      layer.options?.className === "temp-equipment-marker" ||
      layer.options?.className === "temp-equipment-line"
    ) {
      map.removeLayer(layer);
    }
  });

  // Ajouter des marqueurs pour tous les points
  newPoints.forEach((pt, index) => {
    const isFirst = index === 0;
    const tempMarker = L.marker([pt.lat, pt.lon], {
      icon: L.divIcon({
        className: "temp-equipment-marker",
        html: `<div style="background: ${isFirst ? "#8A33A6" : "#4ECDC4"}; width: ${isFirst ? 20 : 16}px; height: ${isFirst ? 20 : 16}px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 8px rgba(138,51,166,0.6);"></div>`,
        iconSize: [isFirst ? 20 : 16, isFirst ? 20 : 16],
        iconAnchor: [isFirst ? 10 : 8, isFirst ? 10 : 8],
      }),
    } as any).addTo(map);
    (tempMarker.options as any).className = "temp-equipment-marker";
  });

  // Dessiner la polyligne si au moins 2 points
  if (newPoints.length >= 2) {
    const latLngs = newPoints.map((pt) => [pt.lat, pt.lon] as [number, number]);
    const polyline = L.polyline(latLngs, {
      color: "#8A33A6",
      weight: 4,
      opacity: 0.7,
      dashArray: "10, 5",
    } as any).addTo(map);
    (polyline.options as any).className = "temp-equipment-line";
  }

  return newPoints;
}

/**
 * Nettoie les marqueurs temporaires de placement d'équipement
 */
export function clearTemporaryMarkers(map: any): void {
  if (!map) return;

  map.eachLayer((layer: any) => {
    if (
      layer.options?.className === "temp-equipment-marker" ||
      layer.options?.className === "temp-equipment-line"
    ) {
      map.removeLayer(layer);
    }
  });
}

/**
 * Finalise le placement d'un équipement en vérifiant les collisions et en calculant les quantités
 */
export async function finalizeEquipmentPlacement(
  map: any,
  equipmentPoints: EquipmentPoint[],
  searchParams: URLSearchParams,
  osmFeatures: any,
  handlers: PlacementHandlers
): Promise<void> {
  try {
    if (!map || equipmentPoints.length < 2) return;

    const geometry = {
      type: "LineString" as const,
      coordinates: equipmentPoints.map((pt) => [pt.lon, pt.lat]),
    };

    // Vérifier les collisions avec les bâtiments
    let collisionCheck;
    try {
      collisionCheck = await checkBuildingCollision(
        geometry.coordinates as [number, number][],
        osmFeatures
      );
    } catch (err) {
      console.error("Erreur lors de la vérification des collisions:", err);
      collisionCheck = { hasCollision: false, buildingNames: [] };
    }

    if (collisionCheck.hasCollision) {
      const buildingList = collisionCheck.buildingNames.slice(0, 3).join(", ");
      const more =
        collisionCheck.buildingNames.length > 3
          ? ` et ${collisionCheck.buildingNames.length - 3} autre(s)`
          : "";

      const confirmed = await toast.confirm(
        `⚠️ Attention : L'équipement traverse ${collisionCheck.buildingNames.length} bâtiment(s): ${buildingList}${more}.\n\nVoulez-vous placer l'équipement malgré tout ?`
      );

      if (!confirmed) {
        handlers.onCancel();
        clearTemporaryMarkers(map);
        return;
      }
    }

    // Si calcul automatique activé, appeler l'API
    let finalElements = searchParams.get("eqElements") || "1";
    const isAutoCalc = searchParams.get("eqAutoCalc") === "true";

    if (isAutoCalc) {
      try {
        const calculationData = {
          geometry,
          equipmentTypeId: parseInt(searchParams.get("eqType") || "1"),
          equipmentSize: searchParams.get("eqSize") || "2m",
          ...(searchParams.get("eqWidth") && {
            width: parseFloat(searchParams.get("eqWidth")!),
          }),
        };

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

        try {
          const response = await fetch(`${API_BASE_URL}/equipments/calculate`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(calculationData),
            signal: controller.signal,
          });

          clearTimeout(timeoutId);

          if (response.ok) {
            const result = await response.json();
            const calculatedCount = result.data.totalCount;

            // Afficher le résultat et demander confirmation
            const details = searchParams.get("eqWidth")
              ? `\n\nDétails:\n- Longueur: ${result.data.totalLength}m\n- Équipements longitudinaux: ${result.data.longitudinalCount}\n- Équipements latéraux: ${result.data.lateralCount}\n- Total: ${calculatedCount}`
              : `\n\nDétails:\n- Longueur: ${result.data.totalLength}m\n- Total: ${calculatedCount}`;

            const confirmed = await toast.confirm(
              `📊 Calcul automatique : ${calculatedCount} équipement(s) nécessaire(s)${details}\n\nVoulez-vous placer ${calculatedCount} équipement(s) ?`
            );

            if (!confirmed) {
              handlers.onCancel();
              clearTemporaryMarkers(map);
              return;
            }

            finalElements = calculatedCount.toString();
          } else {
            console.error("Erreur API calcul:", response.statusText);
            toast.error("Erreur lors du calcul automatique.");
            handlers.onCancel();
            clearTemporaryMarkers(map);
            return;
          }
        } catch (fetchError) {
          clearTimeout(timeoutId);
          if (fetchError instanceof Error && fetchError.name === "AbortError") {
            console.error("Timeout du calcul automatique");
            toast.error("Le calcul automatique a dépassé le délai limite.");
          } else {
            console.error("Erreur réseau calcul automatique:", fetchError);
            toast.error("Erreur réseau lors du calcul automatique.");
          }
          handlers.onCancel();
          clearTemporaryMarkers(map);
          return;
        }
      } catch (error) {
        console.error("Erreur lors du calcul automatique:", error);
        toast.error("Erreur lors du calcul automatique.");
        handlers.onCancel();
        clearTemporaryMarkers(map);
        return;
      }
    }

    // Soumettre via React Router Form
    const formData = new FormData();
    formData.append("intent", "place-equipment");
    formData.append("typeId", searchParams.get("eqType") || "");

    // Ajouter l'eventId directement - plus de lien avec POI
    const eventId = searchParams.get("eventId");
    if (eventId) {
      formData.append("eventId", eventId);
    }

    formData.append("elements", finalElements);
    formData.append("elementLength", searchParams.get("eqLength") || "");
    const lastPoint = equipmentPoints[equipmentPoints.length - 1];
    formData.append("lat", lastPoint.lat.toString());
    formData.append("lon", lastPoint.lon.toString());
    formData.append("geometry", JSON.stringify(geometry));

    // Nettoyer les marqueurs temporaires
    clearTemporaryMarkers(map);

    // Appeler le handler onSubmit
    handlers.onSubmit(formData);
  } catch (error) {
    console.error("Erreur fatale dans finalizeEquipmentPlacement:", error);
    toast.error("Une erreur est survenue lors du placement de l'équipement.");
    clearTemporaryMarkers(map);
    handlers.onCancel();
  }
}

/**
 * Calcule la longueur totale d'une polyligne (somme de tous les segments)
 */
export function calculatePolylineLength(coordinates: [number, number][]): number {
  if (coordinates.length < 2) return 0;

  let totalLength = 0;

  // Parcourir tous les segments consécutifs et additionner leurs longueurs
  for (let i = 0; i < coordinates.length - 1; i++) {
    const [lon1, lat1] = coordinates[i];
    const [lon2, lat2] = coordinates[i + 1];

    // Formule de Haversine pour calculer la distance d'un segment GPS
    const R = 6371000; // Rayon de la Terre en mètres
    const latRad1 = (lat1 * Math.PI) / 180;
    const latRad2 = (lat2 * Math.PI) / 180;
    const deltaLat = ((lat2 - lat1) * Math.PI) / 180;
    const deltaLon = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
      Math.cos(latRad1) * Math.cos(latRad2) * Math.sin(deltaLon / 2) * Math.sin(deltaLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const segmentLength = R * c;

    totalLength += segmentLength;
  }

  return totalLength;
}

/**
 * Formate une longueur en mètres en texte lisible
 */
export function formatLength(meters: number): string {
  if (meters < 1) {
    return `${Math.round(meters * 100)} cm`;
  } else if (meters < 1000) {
    return `${Math.round(meters * 10) / 10} m`;
  } else {
    return `${Math.round(meters / 100) / 10} km`;
  }
}

/**
 * Génère le message d'instruction selon le nombre de points placés
 */
export function getPlacementMessage(pointsCount: number): string {
  if (pointsCount === 0) {
    return "📍 Cliquez pour placer le point de départ";
  } else if (pointsCount === 1) {
    return "📍 Cliquez pour ajouter des points (angles possibles)";
  } else {
    return `📍 Cliquez pour ajouter un point ou terminez (${pointsCount} points)`;
  }
}
