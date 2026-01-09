// Types pour le calendrier de sécurité

export interface Equipment {
  id: number;
  elements: number;
  elementLength?: number | null;
  type: {
    id: number;
    name: string;
  };
}

export interface PointOfInterest {
  id: number;
  name: string;
  address?: string;
  lat: number;
  lon: number;
  comment?: string;
  photos?: unknown;
  expectedInstall?: string;
  expectedRemove?: string;
  geometryId: number;
  eventId?: number;
  equipments?: Equipment[];
}

export interface AttentionPoint {
  id: number;
  name: string;
  address?: string;
  lat: number;
  lon: number;
  comment?: string;
  photos?: unknown;
  eventId: number;
  createdAt: string;
  updatedAt: string;
}

export interface Geometry {
  id: number;
  type: string;
  points: PointOfInterest[];
}

export interface Event {
  id: number;
  title?: string;
  startDate?: string;
  endDate?: string;
  geometries?: Geometry[];
}

export interface EventStatus {
  color: string;
  message: string;
  needsButton: boolean;
}

export interface HighlightedItem {
  pointId: number;
  type: "install" | "remove";
}
