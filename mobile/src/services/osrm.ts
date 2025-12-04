import type { LatLng, Parcours } from "../types";

export async function fetchRoute(points: LatLng[]): Promise<LatLng[]> {
  if (points.length < 2) return [];

  const coordString = points.map(p => `${p.longitude},${p.latitude}`).join(";");
  const url = `http://router.project-osrm.org/route/v1/driving/${coordString}?overview=full&geometries=geojson`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const res = await fetch(url, { signal: controller.signal });
    const json = await res.json();
    if (json.routes && json.routes.length > 0) {
      const coords: number[][] = json.routes[0].geometry.coordinates;
      return coords.map(c => ({ latitude: c[1], longitude: c[0] }));
    }
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchRout2 (points: LatLng[]): Promise<Parcours>
{
  if (points.length < 2) return; // Il faut au moins 2 points pour faire une route

  try
  {
    const coordString = points
      .map((point) => `${point.longitude},${point.latitude}`)
      .join(";");

    const url = `http://router.project-osrm.org/route/v1/driving/${coordString}?overview=full&geometries=geojson`;
    const res = await fetch(url);
    const parcours: Parcours = await res.json();
    return parcours;
  } 
  catch (error) 
  {
    console.error("Erreur OSRM:", error);
  }
};
