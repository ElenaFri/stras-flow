/**
 * Représente les coordonnées géographiques
 * @property latitude - Latitude du point (degrés décimaux)
 * @property longitude - Longitude du point (degrés décimaux)
 */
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

/**
 * Props passées au composant Map
 * Contient l'état de la carte, les données de markers et les callbacks
 */
export interface MapProps {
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
