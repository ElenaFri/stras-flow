<<<<<<< HEAD
/**
 * Représente les coordonnées géographiques
 * @property latitude - Latitude du point (degrés décimaux)
 * @property longitude - Longitude du point (degrés décimaux)
 */
=======
import { EditionFormType } from "./hooks/useEditionForm";
import { MarkersType } from "./hooks/useMarkers";
import { ModalType } from "./hooks/useModals";

>>>>>>> origin/feature/14_base_mobile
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


/**
 * Props passées au composant Map
 * Contient l'état de la carte, les données de markers et les callbacks
 */
export interface MapProps {
<<<<<<< HEAD
  // État et données
  location: LatLng; // Position actuelle de l'utilisateur
  addPoint: boolean; // Indique si l'utilisateur est en mode "ajouter un point"
  markers: MarkerType[]; // Liste de tous les points d'intérêt
  
  // Setters pour le state
  setAddPoint(value: boolean): void; // Change l'état du mode "ajouter"
  setModalVisible(value: boolean): void; // Affiche/masque le modal de création
  setMarkers(value: MarkerType[]): void; // Met à jour la liste des markers
  setTempCoordinate(value: LatLng | null): void; // Stocke les coordonnées du clic
  
  // Callbacks optionnels pour les actions
  onSendMarkers?(): void; // Appelé quand l'utilisateur veut envoyer les données
  onToggleAddPoint?(): void; // Appelé quand l'utilisateur clique sur le bouton "+"
  onEditMarker?(markerId: number): void; // Appelé pour éditer un marker
  onDeleteMarker?(markerId: number): void; // Appelé pour supprimer un marker
}
=======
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
>>>>>>> origin/feature/14_base_mobile
