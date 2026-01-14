import { Event, Geometry, GeoJsonData, Team, Planning, Action,  } from "./types";

export async function getOneProject(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Impossible de télécharger le projet");
  return res.json();
}

/**
 * Charge un événement depuis l'API et le transforme en Project pour le mobile
 */
export async function getEventForMobile(url: string): Promise<Event> {
  const res = await fetch(url);
  
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Impossible de télécharger l'événement (${res.status}): ${errorText}`);
  }
  
  const event = await res.json();
  
  // Transformer l'événement en Project
  const geometries: Geometry[] = (event.geometries || []).map((g: any) => {
    // Les coordonnées peuvent être une string JSON ou déjà un objet
    let geoJsonData: GeoJsonData;
    if (typeof g.coordinates === 'string') {
      geoJsonData = JSON.parse(g.coordinates);
    } else {
      geoJsonData = g.coordinates;
    }
    
    return {
      id: g.id,
      type: g.type,
      data: geoJsonData,
      projectId: event.id,
      points: [], // Pas de POI au début
    };
  });
  
  const mapPlannings = (team: any): Planning[] => {

    return  (team.plannings || []).map((p: any) => ({
      id: p.id,
      teamId: p.teamId,
      route: p.route,
      actions: mapActions(p)
    }))
  }


  const mapActions = (planning: any): Action[] => {
    return (planning.actions || []).map((a: any) => ({
      id: a.id,
      planningId: a.planningId,
      equipmentId: a.equipmentId,
      type: a.type, 
      at: new Date(a.at),
      equipment: a.equipment ? {
        ...a.equipment,
        installAt: a.equipment.installAt ? new Date(a.equipment.installAt) : null,
        removeAt: a.equipment.removeAt ? new Date(a.equipment.removeAt) : null,
        type: a.equipment.type,
      } : null,
      
    }))
  }

  const teams: Team[] = (event.teams || []).map((t: any) => {

    return {
      id: t.id,
      name: t.name,
      eventId: event.id,
      createdAt: new Date(t.createdAt),
      updatedAt: new Date(t.updatedAt),
      plannings: mapPlannings(t) || []
    }
  });
    
  return {
    id: event.id,
    title: event.title,
    startDate: new Date(event.startDate || Date.now()),
    endDate: new Date(event.endDate || Date.now()),
    description: event.description || null,
    geometries,
    teams: teams || [],
  };
}
