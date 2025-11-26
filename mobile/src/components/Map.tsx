import { useRef, useState, useEffect } from "react";
import { View, StyleSheet, Alert, Button, Image, TouchableOpacity, Modal, TextInput, Text } from "react-native";
import MapView, { MapPressEvent, Marker, Callout, Polyline } from "react-native-maps";
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Ionicons } from '@expo/vector-icons';
import Toast from "react-native-toast-message";
import type { MarkerType, MapProps } from "../types";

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

const Map = ({ setTempCoordinate, location, addPoint, setAddPoint, setModalVisible, markers, setMarkers, onSendMarkers, onToggleAddPoint }: MapProps) => 
{
  const mapRef = useRef<MapView>(null);
  const [routeCoordinates, setRouteCoordinates] = useState<{ latitude: number; longitude: number }[]>([]);
  const [remainingRoute, setRemainingRoute] = useState<{latitude:number, longitude:number}[]>([]);
  const visitedMarkersRef = useRef<Set<number>>(new Set());

  const fetchRoute = async (points: { latitude: number; longitude: number }[]) => 
  {
    if (points.length < 2) return; // Il faut au moins 2 points pour faire une route

    try {
      // 1. On transforme le tableau de points en une chaîne de caractères pour OSRM
      // Format OSRM : longitude,latitude;longitude,latitude;...
      const coordString = points
        .map((point) => `${point.longitude},${point.latitude}`)
        .join(";");

      console.log("URL demandée :", coordString); // Pour débugger

      // 2. Appel API avec la liste complète
      const url = `http://router.project-osrm.org/route/v1/driving/${coordString}?overview=full&geometries=geojson`;

      const response = await fetch(url);
      const json = await response.json();

      if (json.routes && json.routes.length > 0) {
        const coordinates = json.routes[0].geometry.coordinates;

        // Conversion pour React Native Maps
        const formattedCoords = coordinates.map((coord: number[]) => ({
          latitude: coord[1],
          longitude: coord[0],
        }));

        setRouteCoordinates(formattedCoords);
        setRemainingRoute(formattedCoords); // Initialise la route restante
      }
    } 
    catch (error) 
    {
      console.error("Erreur OSRM:", error);
      Alert.alert("Erreur", "Impossible de tracer l'itinéraire");
    }
  };

  const handleTraceAll = () => 
  {
    if (!location) {
      Alert.alert("Erreur", "On attend votre géolocalisation...");
      return;
    }
    
    if (markers.length === 0) {
      Alert.alert("Erreur", "Ajoutez des marqueurs sur la carte d'abord !");
      return;
    }

    // On construit le tableau : [Ma Position, Marker 1, Marker 2, Marker 3...]
    // L'ordre est important : la route ira du 1er au dernier élément du tableau
    const allPoints = [location, ...markers.map(m => m.coordinate) // Tous les marqueurs ajoutés
    ];

    fetchRoute(allPoints);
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

    markers.forEach(marker => {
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
      if(addPoint)
      {
        setModalVisible(true);
        setTempCoordinate(e.nativeEvent.coordinate);
        setAddPoint(false);
      }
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
        
        <Marker coordinate={location}>
          <View style={{
            width: 20,
            height: 20,
            borderRadius: 10,
            backgroundColor: "blue",
            borderWidth: 2,
            borderColor: "white"
          }} />
        </Marker>
          {remainingRoute.length > 0 && (
              <Polyline
                coordinates={remainingRoute} // Le tableau rempli par OSRM
                strokeColor="#0000FF"          // Couleur du trait (Bleu)
                strokeWidth={6}                // Épaisseur du trait
              />
            )}
          {markers.map((marker)=> 
          <Marker image={require("../../assets/carte.png")} key={marker.id} draggable onDragEnd={(e) => {
      const newCoord = {
        latitude: e.nativeEvent.coordinate.latitude,
        longitude: e.nativeEvent.coordinate.longitude,
      };
      const newMarkers = markers.map(m =>
        m.id === marker.id ? { ...m, coordinate: newCoord } : m
      );     
      setMarkers(newMarkers );
    }} coordinate={marker.coordinate} >

              <Callout>
                <View style={{ width: 220, padding: 10 }}>
                  <Text style={{ fontWeight: "bold", fontSize: 16, marginBottom: 10}}>{marker.title}</Text>
                  <Text style={{ marginLeft: 5, marginBottom: 10}}>{marker.coordinate.latitude+", "+marker.coordinate.longitude}</Text>
                  <Text style={{ width: 200, marginLeft: 5, marginBottom: 10 }}>{marker.description}</Text>
                  {marker.imageUri && (
                    <Image source={{ uri: marker.imageUri }} style={{ width: 180, height: 100, marginTop: 5, alignSelf:'center', borderRadius: 8 }} />
                  )}
                </View>
              </Callout>
          </Marker>)}

      </MapView>
            <View style={styles.recenterButton}>
              <Button title="Recentrer" onPress={recenter} />
            </View>
            <TouchableOpacity style={styles.routesButton} onPress={handleTraceAll}>
              <MaterialCommunityIcons name="routes" size={60} color="#D8B51E" />
            </TouchableOpacity>
            {/* Connection and Add buttons moved here so the Map component owns map-specific controls */}
            <TouchableOpacity style={styles.connectionButton} onPress={() => onSendMarkers?.()}>
              <Ionicons name="wifi" size={60} color="#D8B51E" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.plusButton} onPress={() => onToggleAddPoint?.()}>
              <Ionicons name="add-circle" size={60} color="#D8B51E" />
            </TouchableOpacity>
     </> 
     )
}

const styles = StyleSheet.create({
  mapView: {
    flex: 1,
    marginTop: 31,
    width: "100%"
  },
  markerImage: {
    width: 35,
    height: 35
  },
  recenterButton: {
    position: "absolute",
    bottom: 40,
    left: 30,
    backgroundColor: "white",
    borderRadius: 5,
    padding: 5,
  },
  routesButton: {
    position: "absolute",
    bottom: 47,
    right: 90,
  },
  plusButton: {
    position: "absolute",
    bottom: 40,
    right: 30,
  },
  connectionButton: {
    position: "absolute",
    bottom: 120,
    right: 30,
  },
})

export default Map;
