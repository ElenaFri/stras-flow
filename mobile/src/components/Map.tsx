// src/components/Map.tsx
import { useRef, useState, useEffect } from "react";
import { StyleSheet, Alert } from "react-native";
import MapView, {
  MapPressEvent,
  Marker,
  Polyline,
  Polygon,
  LatLng,
  MarkerDragStartEndEvent,
} from "react-native-maps";

import Toast from "react-native-toast-message";
import type { MapProps, MarkerType } from "../types";
import { fetchRout2 } from "../services/osrm";
import { MarkerModal } from "./MarkerModal";
import { RouteButton } from "./RouteButton";
//import { ConnectionButton } from "./ConnectionButton";
import PlusButton from "./PlusButton";
import { RecenterButton } from "./RecentrerButton";

// -------------------------------------------------------------
// Distance utilitaire
// -------------------------------------------------------------
function getDistanceFromLatLonInMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) {
  const R = 6371000; // mètres
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// -------------------------------------------------------------
// Conversion GeoJSON [lon, lat] → { latitude, longitude }
// Gère Polygon ET LineString
// -------------------------------------------------------------
function convertGeometryCoordinates(geometry: any): LatLng[] {
  if (!geometry?.data) return [];

  const geo = geometry.data;

  // --- Cas 1 : POLYGON ---
  if (geo.type === "Polygon") {
    const ring = geo.coordinates?.[0];
    if (!Array.isArray(ring)) return [];
    return ring.map(([lon, lat]: [number, number]) => ({
      latitude: lat,
      longitude: lon,
    }));
  }

  // --- Cas 2 : LINESTRING ---
  if (geo.type === "LineString") {
    if (!Array.isArray(geo.coordinates)) return [];
    return geo.coordinates.map(([lon, lat]: [number, number]) => ({
      latitude: lat,
      longitude: lon,
    }));
  }

  return [];
}

// -------------------------------------------------------------
// MAP COMPONENT
// -------------------------------------------------------------
export const Map = ({
  location,
  markers,
  modals,
  editions,
  setTempCoordinate,
  geometries,
}: MapProps) => {
  const mapRef = useRef<MapView>(null);

  const [remainingRoute, setRemainingRoute] = useState<LatLng[]>([]);
  const visitedMarkersRef = useRef<Set<number>>(new Set());

  // -------------------------------------------------------------
  // Trace OSRM
  // -------------------------------------------------------------
  const handleTraceAll = async () => {
    if (!location) {
      Alert.alert("Erreur", "En attente de géolocalisation…");
      return;
    }

    if (markers.markers.length === 0) {
      Alert.alert("Erreur", "Ajoutez d'abord un point d'intérêt !");
      return;
    }

    const allPoints = [location, ...markers.markers.map((m) => m.coordinate)];
    const parcours = await fetchRout2(allPoints);

    const coords = parcours.routes[0].geometry.coordinates.map(
      (coord: number[]) => ({
        latitude: coord[1],
        longitude: coord[0],
      })
    );

    setRemainingRoute(coords);
  };

  // -------------------------------------------------------------
  // Mise à jour de la route restante
  // -------------------------------------------------------------
  useEffect(() => {
    if (!location || remainingRoute.length === 0) return;

    const threshold = 1; // 1 mètre
    let indexToKeep = 0;

    for (let i = 0; i < remainingRoute.length; i++) {
      const p = remainingRoute[i];
      const d = getDistanceFromLatLonInMeters(
        location.latitude,
        location.longitude,
        p.latitude,
        p.longitude
      );

      if (d > threshold) {
        indexToKeep = i;
        break;
      }
    }

    setRemainingRoute((prev) => [...prev.slice(indexToKeep)]);
  }, [location]);

  // -------------------------------------------------------------
  // Toast "arrivé au POI"
  // -------------------------------------------------------------
  useEffect(() => {
    if (!location) return;

    markers.markers.forEach((marker) => {
      if (visitedMarkersRef.current.has(marker.id)) return;

      const d = getDistanceFromLatLonInMeters(
        location.latitude,
        location.longitude,
        marker.coordinate.latitude,
        marker.coordinate.longitude
      );

      if (d < 10) {
        visitedMarkersRef.current.add(marker.id);
        Toast.show({
          text1: `Arrivé au point : ${marker.title}`,
        });
      }
    });
  }, [location, markers]);

  // -------------------------------------------------------------
  // Recentrage
  // -------------------------------------------------------------
  const recenter = () => {
    if (!location || !mapRef.current) return;

    mapRef.current.animateToRegion(
      {
        latitude: location.latitude,
        longitude: location.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      },
      300
    );
  };

  // -------------------------------------------------------------
  // Click sur la carte → ajout POI
  // -------------------------------------------------------------
  const handlePressMap = (e: MapPressEvent) => {
    if (markers.addPoint) {
      modals.setModalVisible(true);
      setTempCoordinate(e.nativeEvent.coordinate);
      markers.setAddPoint(false);
    }
  };

  // -------------------------------------------------------------
  // Drag marker
  // -------------------------------------------------------------
  const handleDragEnd = (e: MarkerDragStartEndEvent, marker: MarkerType) => {
    const newCoord = {
      latitude: e.nativeEvent.coordinate.latitude,
      longitude: e.nativeEvent.coordinate.longitude,
    };

    markers.setMarkers((prev) =>
      prev.map((m) => (m.id === marker.id ? { ...m, coordinate: newCoord } : m))
    );
  };

  // -------------------------------------------------------------
  // RENDER
  // -------------------------------------------------------------
  return (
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
        onPress={handlePressMap}
      >
        {/* Position utilisateur */}
        <Marker style={styles.markerLocation} coordinate={location} />

        {/* 🔥 AFFICHAGE DES GÉOMÉTRIES DU PROJET (Polygon + LineString) 🔥 */}
        {geometries?.map((geom) => {
          const coords = convertGeometryCoordinates(geom);
          if (!coords.length) return null;

          if (geom.data.type === "Polygon") {
            return (
              <Polygon
                key={geom.id}
                coordinates={coords}
                strokeColor="#737373"
                fillColor="#C997EA80"
                strokeWidth={2}
              />
            );
          }

          if (geom.data.type === "LineString") {
            return (
              <Polyline
                key={geom.id}
                coordinates={coords}
                strokeColor="#FF0000"
                strokeWidth={4}
              />
            );
          }

          return null;
        })}

        {/* Markers POI */}
        {markers.markers.map((marker) => (
          <Marker
            key={marker.id}
            image={require("../../assets/carte.png")}
            draggable
            coordinate={marker.coordinate}
            onDragEnd={(e) => handleDragEnd(e, marker)}
            onPress={() => editions.setMarkerId(marker.id)}
          />
        ))}

        {/* Polyline OSRM (parcours calculé) */}
        {remainingRoute.length > 0 && (
          <Polyline
            coordinates={remainingRoute}
            strokeColor="#0000FF"
            strokeWidth={6}
          />
        )}
      </MapView>

      {/* Boutons UI */}
      <RecenterButton onPress={recenter} />
      <RouteButton onPress={handleTraceAll} />
      {/*<ConnectionButton
        onPress={() => modals.setConnectionModalVisible(true)}
      />*/}
      <PlusButton onPress={markers.showToast} />
      <MarkerModal markers={markers} editions={editions} />
    </>
  );
};

const styles = StyleSheet.create({
  mapView: {
    flex: 1,
    marginTop: 31,
    width: "100%",
  },
  markerLocation: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "blue",
    borderWidth: 2,
    borderColor: "white",
  },
});
