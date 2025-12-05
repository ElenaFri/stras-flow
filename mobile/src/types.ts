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

  geometries?: Geometry[];
}

export type Project = {
  id: number;
  name: string;
  date: Date;
  startDate: Date | null;
  endDate: Date | null;
  description: string | null;
  geometries: Geometry[];
};

// 🔥 Correction : accepter Polygon ET LineString
export interface GeoJsonData {
  type: "Polygon" | "LineString";
  coordinates: number[][][] | number[][]; 
}

export type Geometry = {
  id: number;
  type: string;
  data: GeoJsonData;
  projectId: number;
  points: PointOfInterest[];
};

export type PlacedEquipment = {
  id: number;
  typeId: number;
  poiId: number;
  quantity: number;
  lat: number;
  lon: number;
  createdAt: Date;
};

export type EquipmentType = {
  id: number;
  name: string;
  description: string | null;
  sizes: JSON | null;
  createdAt: Date;
  equipments: PlacedEquipment[];
};

export type PointOfInterest = {
  id: number;
  name: string;
  address: string | null;
  lat: number;
  lon: number;
  comment: string | null;
  photos: string[] | null;
  orderIndex: number | null;
  expectedInstall: Date | null;
  expectedRemove: Date | null;
  geometryId: number;
  equipments: PlacedEquipment[];
};
