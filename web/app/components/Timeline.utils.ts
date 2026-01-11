interface Event {
  id: string | number;
  title: string;
  startDate: string;
  type?: "install" | "remove";
  equipmentTypeName?: string;
  equipmentTypeId?: number;
  poiId?: number;
  elements?: number;
}

interface NextAction {
  date: Date;
  description: string;
}

export function calculateNextAction(events: Event[]): NextAction | null {
  const now = new Date();
  const COMPLETED_DATE = new Date("1982-03-20T00:00:00.000Z");
  
  const futureEvents = events
    .map(event => ({ ...event, date: new Date(event.startDate) }))
    .filter(event => {
      // Exclure les événements passés
      if (event.date < now) return false;
      
      // Exclure les événements marqués comme accomplis (date 1982)
      if (event.date.getTime() === COMPLETED_DATE.getTime()) return false;
      
      return true;
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  if (futureEvents.length === 0) return null;

  const firstEventDate = futureEvents[0].date;
  const sameTimeEvents = futureEvents.filter(
    e => e.date.getTime() === firstEventDate.getTime()
  );

  // Compter par type (nombre d'éléments, pas d'équipements)
  const typeCount = sameTimeEvents.reduce((acc, event) => {
    const typeName = event.equipmentTypeName || "équipement";
    const action = event.type === "remove" ? "-" : "+";
    const key = `${action}|${typeName}`;
    const elementsCount = event.elements || 1;
    acc[key] = (acc[key] || 0) + elementsCount;
    return acc;
  }, {} as Record<string, number>);

  const actions = Object.entries(typeCount).map(([key, count]) => {
    const [sign, typeName] = key.split("|");
    const lowerTypeName = typeName.toLowerCase();
    // Pluraliser si count > 1 (ajouter un 's' seulement si le nom ne se termine pas déjà par 's')
    const displayName = count > 1 && !lowerTypeName.endsWith('s') ? `${lowerTypeName}s` : lowerTypeName;
    return `${sign} ${count} ${displayName}`;
  });

  return {
    date: firstEventDate,
    description: actions.join(", ")
  };
}
