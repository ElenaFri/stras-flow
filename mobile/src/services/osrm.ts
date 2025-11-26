import type { LatLng } from "../types";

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
