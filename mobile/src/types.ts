import { EditionFormType } from "./hooks/useEditionForm";
import { MarkersType } from "./hooks/useMarkers";
import { ModalType } from "./hooks/useModals";

export type LatLng = { latitude: number; longitude: number };

export type MarkerType = {
  coordinate: LatLng;
  title: string;
  description: string;
  id: number;
  imageUri: string | null;
};

export type Parcours = {
  code: string;
  routes: route[];
  waypoints: waypoint[];
};

export type route = {
  legs: leg[];
  weight_name: string;
  geometry: geometryOrsm;
  weight: number;
  duration: number;
  distance: number;
};

export type leg = {
  step: any;
  weight: number;
  summary: "";
  duration: number;
  distance: number;
};

export type waypoint = {
  hint: string;
  location: number[];
  name: string;
  distance: number;
};

export type geometryOrsm = {
  coordinates: number[][];
  type: string;
};

export interface MapProps {
  location: LatLng;
  markers: MarkersType;
  modals: ModalType;
  editions: EditionFormType;
  setTempCoordinate(value: LatLng | null): void;
  onSendMarkers?(): void;
  onToggleAddPoint?(): void;
  onEditMarker?(markerId: number): void;
  onDeleteMarker?(markerId: number): void;
  equipments?: PlacedEquipment[];
  geometries?: Geometry[];
}

export type Event = {
  id: number;
  title: string;
  startDate: Date;
  endDate: Date;
  description: string | null;
  geometries: Geometry[];
  teams: Team[]
};

// 🔥 Correction : accepter Polygon ET LineString
export interface GeoJsonData {
  type: "Polygon" | "LineString";
  coordinates: number[][][] | number[][]; 
}

enum GeometryType {
  "ZONE",
  "PARCOURS"
}

export type Geometry = {
  id: number;
  eventId: number;
  type: GeometryType;
  name: string;
  color: string;
  startTime: Date | null;
  speedMin: number | null;
  speedMax: number | null;
  coordinates: GeoJsonData;
};

export type PlacedEquipment = {
  id: number;
  typeId: number;
  poiId: number;
  elements: number;
  elementLength: number | null;
  lat: number;
  lon: number;
  geometry: JSON | null;
  installAt: Date | null;
  removeAt: Date | null;
  comment: string | null;
  actions: Action[];
  type: EquipmentType;
};

export type EquipmentType = {
  id: number;
  name: string;
  description: string | null;
  sizes: JSON | null;
  createdAt: Date;
  equipments: PlacedEquipment[];
};

export type Team = {
  id: number;
  name: string;
  eventId: number;
  createdAt: Date;
  updatedAt: Date;
  plannings: Planning[];
}


export type Planning = {
  id: number;
  teamId: number;
  route: JSON | null;
  actions: Action[];
}

export enum ActionType {
  INSTALL,
  REMOVE,
}

export type Action = {
  id: number;
  planningId: number;
  equipmentId: number;
  type: ActionType;
  at: Date;
  equipment: PlacedEquipment;
};
