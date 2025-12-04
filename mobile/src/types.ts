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
export type Parcours =
{
  code: string
  routes: route[]
  waypoints: waypoint[]
}
export type route = 
{
  legs: leg[];
  weight_name: string;
  geometry: geometry;
  weight: number;
  duration: number;
  distance: number;
}

export type leg = 
{
  step: any;
  weight: number,
  summary: "",
  duration: number,
  distance: number,
}

export type waypoint = {
  hint: string;
  location: number[];
  name: string;
  distance: number;
}

export type geometry = {
  coordinates: number[][];
  type: string;
}


export interface MapProps {
  location: LatLng;
  markers: MarkersType
  modals: ModalType;
  editions : EditionFormType
  setTempCoordinate(value: LatLng | null): void;
  onSendMarkers?(): void;
  onToggleAddPoint?(): void;
  onEditMarker?(markerId: number): void;
  onDeleteMarker?(markerId: number): void;
}