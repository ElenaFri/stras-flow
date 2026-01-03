import { Project, Geometry, GeoJsonData } from "./types";

export async function getOneProject(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Impossible de télécharger le projet");
  return res.json();
}

/**
 * Charge un événement depuis l'API et le transforme en Project pour le mobile
 */
export async function getEventForMobile(url: string): Promise<Project> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Impossible de télécharger l'événement");
  
  const event = await res.json();
  
  // Transformer l'événement en Project
  const geometries: Geometry[] = (event.geometries || []).map((g: any) => ({
    id: g.id,
    type: g.type,
    data: g.coordinates as GeoJsonData,
    projectId: event.id,
    points: [], // Pas de POI au début
  }));
  
  const project: Project = {
    id: event.id,
    name: event.title,
    date: new Date(event.startDate),
    startDate: event.startDate ? new Date(event.startDate) : null,
    endDate: event.endDate ? new Date(event.endDate) : null,
    description: event.description || null,
    geometries,
  };
  
  return project;
}
