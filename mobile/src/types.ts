/**
 * Représente les coordonnées géographiques
 * @property latitude - Latitude du point (degrés décimaux)
 * @property longitude - Longitude du point (degrés décimaux)
 */
import { EditionFormType } from "./hooks/useEditionForm";
import { MarkersType } from "./hooks/useMarkers";
import { ModalType } from "./hooks/useModals";

export type LatLng = { latitude: number; longitude: number };

/**
 * Représente un point d'intérêt sur la carte
 * @property coordinate - Position géographique du point
 * @property title - Titre/nom du point
 * @property description - Description détaillée du point
 * @property id - Identifiant unique (généré avec Date.now())
 * @property imageUri - URI de l'image associée au point (optionnel)
 */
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
  geometry: Geometry;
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

export type Geometry = {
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
  geometries?: Geometry[];
  pois?: any[];
}