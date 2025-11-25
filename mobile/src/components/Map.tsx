import { useRef, useState, useEffect } from "react";
import { View, StyleSheet, Alert, Button, Image, TouchableOpacity, Modal, TextInput, Text } from "react-native";
import MapView, { MapPressEvent, Marker, Callout, Polyline } from "react-native-maps";
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

type MarkerType = {
  coordinate: { latitude: number; longitude: number };
  title: string;
  description: string;
  id: number;
  imageUri: string;
};

interface MapProps
{
    location: { latitude: number; longitude: number },
    addPoint: boolean,
    markers: MarkerType[]
    setAddPoint(value: boolean): void,
    setModalVisible(value: boolean): void,
    setMarkers(value: MarkerType[]) : void
    setTempCoordinate(value: {latitude: number, longitude: number} | null): void;
}

const Map = ({setTempCoordinate, location, addPoint, setAddPoint, setModalVisible, markers, setMarkers}: MapProps) => 
{
  const mapRef = useRef<MapView>(null);
  const [routeCoordinates, setRouteCoordinates] = useState<{ latitude: number; longitude: number }[]>([]);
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
    const allPoints = [...markers.map(m => m.coordinate) // Tous les marqueurs ajoutés
    ];

    fetchRoute(allPoints);
  };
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
{routeCoordinates.length > 0 && (
    <Polyline
      coordinates={routeCoordinates} // Le tableau rempli par OSRM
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
})

export default Map;
