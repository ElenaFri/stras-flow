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
  firstEvent: Event; // Pour accéder aux infos de filtre
}

export function calculateNextActions(events: Event[]): NextAction[] {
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

  if (futureEvents.length === 0) return [];

  // Grouper les événements par date/heure
  const groupedByTime = new Map<number, typeof futureEvents>();
  futureEvents.forEach(event => {
    const timestamp = event.date.getTime();
    if (!groupedByTime.has(timestamp)) {
      groupedByTime.set(timestamp, []);
    }
    groupedByTime.get(timestamp)!.push(event);
  });

  // Créer une NextAction pour chaque groupe
  const actions: NextAction[] = [];
  groupedByTime.forEach((sameTimeEvents, timestamp) => {
    // Compter par type (nombre d'éléments, pas d'équipements)
    const typeCount = sameTimeEvents.reduce((acc, event) => {
      const typeName = event.equipmentTypeName || "équipement";
      const action = event.type === "remove" ? "-" : "+";
      const key = `${action}|${typeName}`;
      const elementsCount = event.elements || 1;
      acc[key] = (acc[key] || 0) + elementsCount;
      return acc;
    }, {} as Record<string, number>);

    const actionDescriptions = Object.entries(typeCount).map(([key, count]) => {
      const [sign, typeName] = key.split("|");
      const lowerTypeName = typeName.toLowerCase();
      // Pluraliser si count > 1 (ajouter un 's' seulement si le nom ne se termine pas déjà par 's')
      const displayName = count > 1 && !lowerTypeName.endsWith('s') ? `${lowerTypeName}s` : lowerTypeName;
      return `${sign} ${count} ${displayName}`;
    });

    actions.push({
      date: new Date(timestamp),
      description: actionDescriptions.join(", "),
      firstEvent: sameTimeEvents[0] // Garder le premier événement pour les infos de filtre
    });
  });

  return actions;
}
