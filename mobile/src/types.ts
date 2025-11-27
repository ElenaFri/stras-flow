export type LatLng = { latitude: number; longitude: number };

export type MarkerType = {
  coordinate: LatLng;
  title: string;
  description: string;
  id: number;
  imageUri: string | null;
};

export interface MapProps {
  location: LatLng;
  addPoint: boolean;
  markers: MarkerType[];
  setAddPoint(value: boolean): void;
  setModalVisible(value: boolean): void;
  setMarkers(value: MarkerType[]): void;
  setTempCoordinate(value: LatLng | null): void;
  onSendMarkers?(): void;
  onToggleAddPoint?(): void;
  onEditMarker?(markerId: number): void;
  onDeleteMarker?(markerId: number): void;
}
