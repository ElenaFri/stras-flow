// src/components/Map.tsx
import { useRef, useState, useEffect, forwardRef, useImperativeHandle } from "react";
import MapView, {
  MapPressEvent,
  Marker,
  Polyline,
  Polygon,
  LatLng,
  MarkerDragStartEndEvent,
} from "react-native-maps";

import { View, StyleSheet, Alert, TouchableOpacity, Text, Image} from "react-native";
import Toast from "react-native-toast-message";
import type { MapProps, MarkerType } from "../types";
import { fetchRout2, fetchRoute } from "../services/osrm";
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
  if (!geometry) return [];

  if (geometry.type === "Polygon") {
    return geometry.coordinates[0].map(([lon, lat]: number[]) => ({
      latitude: lat,
      longitude: lon,
    }));
  }

  if (geometry.type === "LineString") {
    return geometry.coordinates.map(([lon, lat]: number[]) => ({
      latitude: lat,
      longitude: lon,
    }));
  }

  return [];
}

function convertEquipmentGeometry(geometry: any): LatLng[] {
  if (!geometry) return [];

  if (geometry.type === "LineString") {
    return geometry.coordinates.map(([lon, lat]: number[]) => ({
      latitude: lat,
      longitude: lon,
    }));
  }

  return [];
}




// -------------------------------------------------------------
// MAP COMPONENT
// -------------------------------------------------------------
export const Map = forwardRef<any, MapProps>(({
  location,
  markers,
  modals,
  editions,
  setTempCoordinate,
  geometries,
  equipments
}, ref) => {
  const mapRef = useRef<MapView>(null);

  const [remainingRoute, setRemainingRoute] = useState<LatLng[]>([]);
  const visitedMarkersRef = useRef<Set<number>>(new Set());
  const [selectedEquipment, setSelectedEquipment] = useState<any | null>(null);

  // Expose focus methods to parent components
  useImperativeHandle(ref, () => ({
  focusOnPoint: (point: { lat: number; lon: number }) => {
    if (mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: point.lat,
          longitude: point.lon,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        },
        300
      );
    }
  },

  focusOnGeometry: (geometry: any) => {
    const coords = convertGeometryCoordinates(geometry.data ?? geometry);
    if (coords.length > 0 && mapRef.current) {
      mapRef.current.fitToCoordinates(coords, {
        edgePadding: { top: 100, right: 100, bottom: 100, left: 100 },
        animated: true,
      });
    }
  },

  // 🚀 Nouvelle méthode pour aller à un équipement
  goToEquipment: async (lat: number, lon: number, currentLocation: LatLng) => {
    if (!mapRef.current) return;

    // Calculer la route depuis la position actuelle
    const route = await fetchRoute([currentLocation, { latitude: lat, longitude: lon }]);
    
    if (route.length > 0) {
      setRemainingRoute(route); // Afficher la route
      mapRef.current.animateToRegion(
        {
          latitude: lat,
          longitude: lon,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        },
        500
      );
    } else {
      Alert.alert("Erreur", "Impossible de calculer l'itinéraire vers cet équipement.");
    }
  }
}));


  // -------------------------------------------------------------
  // Recentrer la carte sur les géométries chargées
  // -------------------------------------------------------------
  useEffect(() => {
    if (!geometries || geometries.length === 0) return;
    
    const allCoords: LatLng[] = [];
    geometries.forEach((geom) => {
      const geo = geom.data ?? geom;
      const coords = convertGeometryCoordinates(geo);
      allCoords.push(...coords);
    });


    if (allCoords.length > 0 && mapRef.current) {
      mapRef.current.fitToCoordinates(allCoords, {
        edgePadding: { top: 100, right: 100, bottom: 100, left: 100 },
        animated: true,
      });
    }
  }, [geometries]);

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

  useEffect(() => {
}, [equipments]);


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
        <Marker coordinate={location}  >
          <View style={styles.markerLocation} />
           </Marker> 

        {/* 🔥 AFFICHAGE DES GÉOMÉTRIES DU PROJET (Polygon + LineString) 🔥 */}
        {geometries?.map((geom) => {
          const geo = geom.data ?? geom; // 🔥 compat backend / mobile
          const coords = convertGeometryCoordinates(geo);
          if (!coords.length) return null;

          if (geo.type === "Polygon") {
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

          if (geo.type === "LineString") {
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


        {/* 🧰 ÉQUIPEMENTS DU PLANNING */}
        {equipments?.map((eq, index) => {
          // 🟢 Équipement AVEC géométrie → ligne
          if (eq.geometry && (eq.geometry as any).type === "LineString") {
            const coords = convertEquipmentGeometry(eq.geometry);
            if (!coords.length) return null;

            return (
              <Polyline
                key={`equipment-line-${eq.id}-${index}`}
                coordinates={coords}
                strokeColor="#00C897"
                strokeWidth={6}
                tappable={true} // ← indispensable pour onPress sur Polyline
                onPress={() => {
                  setSelectedEquipment(eq)
                }}
              />
            );
          }

          // 🔵 Équipement SANS géométrie → point
          if (typeof eq.lat === "number" && typeof eq.lon === "number") {
            return (
              <Marker
                key={`equipment-marker-${eq.id}-${index}`}
                coordinate={{ latitude: eq.lat, longitude: eq.lon }}
                onPress={() => setSelectedEquipment(eq)}
              >
                <View style={{ width: 40, height: 40 }}>
                  <Image
                    source={require("../../assets/un-camion.png")}
                    style={{ width: 40, height: 40 }}
                  />
                </View>
              </Marker>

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
      {selectedEquipment && (
        <View style={styles.equipmentModal}>
          <Text style={styles.modalTitle}>{selectedEquipment.type?.name}</Text>
          <Text style={styles.modalText}>{selectedEquipment.comment}</Text>
          {selectedEquipment.installAt && (
            <Text style={styles.modalText}>
              Installé le : {new Date(selectedEquipment.installAt).toLocaleString()}
            </Text>
          )}
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setSelectedEquipment(null)}
          >
            <Text>Fermer</Text>
          </TouchableOpacity>
        </View>
    )}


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
});

const styles = StyleSheet.create({
  // Conteneur principal de la carte (remplit tout l'espace disponible)
  mapView: {
    flex: 1,
    marginTop: 31, // Espacement par rapport au haut (status bar + header)
    width: "100%"
  },

  // Icône du marker (non utilisé actuellement)
  markerImage: {
    width: 35,
    height: 35
  },


  // Bouton pour ajouter un nouveau point
  plusButton: {
    position: "absolute",
    bottom: 40,
    right: 30,
  },

  // Conteneur semi-transparent du modal (fond sombre)
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },

  // Contenu du modal des détails du marker
  markerModalContent: {
    width: 300,
    backgroundColor: "white",
    padding: 20,
    borderRadius: 10,
  },

  // Style pour les titres de sections dans les modals
  titleModal: {
    fontWeight: "bold",
    fontSize: 14,
    marginTop: 10,
    marginBottom: 5,
  },

  // Bouton de fermeture (croix) en haut à droite du modal
  closeButton: {
    position: "absolute",
    top: 5,
    right: 5,
    padding: 15, // Augmente la zone de clic
    borderRadius: 20,
  },

  // Style pour le marker de localisation
  markerLocation: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "blue",
    borderWidth: 2,
    borderColor: "white"    
  },
  equipmentModal: {
  position: "absolute",
  bottom: 50,
  left: 20,
  right: 20,
  backgroundColor: "white",
  borderRadius: 10,
  padding: 15,
  shadowColor: "#000",
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.3,
  shadowRadius: 4,
  elevation: 5,
  zIndex: 1000,
},

modalTitle: {
  fontSize: 16,
  fontWeight: "bold",
  marginBottom: 5,
},

modalText: {
  fontSize: 14,
  marginBottom: 3,
},

});

