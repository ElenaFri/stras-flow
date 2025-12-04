import { useRef, useState, useEffect } from "react";
import { View, StyleSheet, Alert} from "react-native";
import MapView, { MapPressEvent, Marker, Polyline, LatLng, MarkerDragStartEndEvent } from "react-native-maps";
import Toast from "react-native-toast-message";
import type { MapProps, MarkerType } from "../types";
import { ScannQrCode } from "./ScannerQrCode";
import { fetchRout2 } from "../services/osrm";
import { MarkerModal } from "./MarkerModal";
import { RouteButton } from "./RouteButton";
import { ConnectionButton } from "./ConnectionButton";
import PlusButton from "./PlusButton";
import { RecenterButton } from "./RecentrerButton";

function getDistanceFromLatLonInMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371000; // rayon de la Terre en mètres
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI/180) * Math.cos(lat2 * Math.PI/180) *
    Math.sin(dLon/2) * Math.sin(dLon/2)
  ;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  const d = R * c;
  return d;
}

export const Map = ({ location, markers, modals, editions, setTempCoordinate }: MapProps) => 
{
  const mapRef = useRef<MapView>(null);
  const [remainingRoute, setRemainingRoute] = useState<LatLng[]>([]);
  const visitedMarkersRef = useRef<Set<number>>(new Set());

  const handleConnection = () => 
  {
    modals.setConnectionModalVisible(!modals.connectionModalVisible);
  }

  const handleTraceAll = async() => 
  {
    if (!location) {
      Alert.alert("Erreur", "On attend votre géolocalisation...");
      return;
    }
    
    if (markers.markers.length === 0) {
      Alert.alert("Erreur", "Ajoutez des marqueurs sur la carte d'abord !");
      return;
    }
    
    const allPoints = [location, ...markers.markers.map(m => m.coordinate)];
    const parcours = await fetchRout2(allPoints);
    const coordinates = parcours.routes[0].geometry.coordinates;
    const formattedCoords: LatLng[] = coordinates.map((coord: number[]) => ({
      latitude: coord[1],
      longitude: coord[0],
    }));

    setRemainingRoute(formattedCoords);
  };
  
  useEffect(() => {
    if (!location || remainingRoute.length === 0) return;

    // On cherche le premier point de la route restante proche de l'utilisateur
    const threshold = 1; // mètre de tolérance
    let indexToKeep = 0;
    for (let i = 0; i < remainingRoute.length; i++) {
      const point = remainingRoute[i];
      const distance = getDistanceFromLatLonInMeters(
        location.latitude, location.longitude,
        point.latitude, point.longitude
      );
      if (distance > threshold) {
        indexToKeep = i;
        break;
      }
    }

    setRemainingRoute(prev => [...prev.slice(indexToKeep)]); // on enlève les points déjà passés
  }, [location]);

  useEffect(() => {
    if (!location) return;

    markers.markers.forEach(marker => {
      if (visitedMarkersRef.current.has(marker.id)) return;

      const distance = getDistanceFromLatLonInMeters(
        location.latitude,
        location.longitude,
        marker.coordinate.latitude,
        marker.coordinate.longitude
      );

      const threshold = 10; // distance en mètres
      if (distance < threshold) {
        visitedMarkersRef.current.add(marker.id);
        Toast.show({
          text1: `Vous êtes arrivé au point "${marker.title}" !`,
        });
      }
    });
  }, [location, markers]);

  const recenter = () => {
    if (!location || !mapRef.current) return;
    mapRef.current.animateToRegion(
      {
        latitude: location.latitude,
        longitude: location.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      },
      500
    );
  };

  const handlePressMap = (e: MapPressEvent) =>
  {
    if(markers.addPoint)
    {
      modals.setModalVisible(true);
      setTempCoordinate(e.nativeEvent.coordinate);
      markers.setAddPoint(false);
    }
  }

  const handleDragEnd = (e: MarkerDragStartEndEvent, marker: MarkerType) =>
  {
    const newCoord = {
      latitude: e.nativeEvent.coordinate.latitude,
      longitude: e.nativeEvent.coordinate.longitude,
    };
    const newMarkers = markers.markers.map(m =>
      m.id === marker.id ? { ...m, coordinate: newCoord } : m
    );     
    markers.setMarkers(newMarkers );
  }

  return(
  <>
    <MapView
        ref={mapRef}
        style={styles.mapView}
        initialRegion={{
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
        showsUserLocation={false}
        onPress={(e) => {handlePressMap(e)}}
      >
        
        <Marker style={styles.markerLocation} coordinate={location}/>
          {remainingRoute.length > 0 && (
              <Polyline
                coordinates={remainingRoute}    // Le tableau rempli par OSRM
                strokeColor="#0000FF"        // Couleur du trait (Bleu)
                strokeWidth={6}                // Épaisseur du trait
              />
            )}
          {markers.markers.map((marker)=> 
          <Marker image={require("../../assets/carte.png")} key={marker.id} draggable onDragEnd={(e) => handleDragEnd(e, marker)} coordinate={marker.coordinate} onPress={() => editions.setMarkerId(marker.id)} />
          )}

    </MapView>

    <RecenterButton onPress={recenter}/>
    <RouteButton onPress={handleTraceAll}/>
    <ConnectionButton onPress={() => modals.setConnectionModalVisible(true)}/>
    <PlusButton onPress={markers.showToast}/>
    <ScannQrCode/>
    <MarkerModal markers={markers} editions={editions} />
  </> 
  );
}

const styles = StyleSheet.create({
  mapView: {
    flex: 1,
    marginTop: 31,
    width: "100%"
  },
  markerLocation: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "blue",
    borderWidth: 2,
    borderColor: "white"    
  }
});