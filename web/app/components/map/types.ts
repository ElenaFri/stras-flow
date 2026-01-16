export interface Equipment {
  id: string;
  name: string;
  type: string;
  elements: number;
  elementLength?: number | null;
  coordinates: [number, number];
  timestamp: string;
  poiId?: number;
}

export interface BackendEquipment {
  id: number;
  typeId: number;
  eventId: number;
  poiId: number;
  elements: number;
  elementLength?: number | null;
  lat: number;
  lon: number;
  geometry?: {
    type: "LineString";
    coordinates: [number, number][];
  } | null;
  installAt?: string | null;
  removeAt?: string | null;
  type?: {
    id: number;
    name: string;
    description?: string;
  };
}

export interface POI {
  id: number;
  name: string;
  address?: string;
  lat: number;
  lon: number;
  eventId?: number;
  photos?: string[];
  comment?: string;
  treated?: boolean;
}

export interface EquipmentType {
  id: number;
  name: string;
  description?: string;
  sizes?: string[];
}

export interface FrontendEquipmentType {
  value: string;
  label: string;
  backendId: number;
  backendName: string;
}
