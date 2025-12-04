import React, { use, useEffect, useState } from "react";
import { View, StyleSheet, Alert, TouchableOpacity } from "react-native";
import Toast from "react-native-toast-message";
import { Map } from "./src/components/Map";
import { FontAwesome6 } from "@expo/vector-icons";
import { useLocationTracking } from "./src/hooks/useLocationTracking";
import { useWebSocket } from "./src/hooks/useWebSocket";
import { LatLng, Polygon } from "react-native-maps";
import { useModals } from "./src/hooks/useModals";
import { useMarkers } from "./src/hooks/useMarkers";
import { useEdition } from "./src/hooks/useEditionForm";
import { MarkerInputModal } from "./src/components/MarkerInputModal";
import { useImage } from "./src/hooks/useImage";
import { ListModal } from "./src/components/PointsListeModal";
import { ConnectionModal } from "./src/components/ConnectionModal";
import { useProject } from "./src/hooks/useProject";
import { ScannQrCode } from "./src/components/ScannerQrCode";

  type GeoJSONPosition = [number, number];
  interface GeoJSONPolygon 
  {
    type: "Polygon";
    coordinates: GeoJSONPosition[][];
  }

export default function App() {
  
  const modals = useModals();
  const projectHook = useProject();
  const markers = useMarkers();
  const editions = useEdition({markers: markers.markers, setMarkers: markers.setMarkers, modals} );
  const image = useImage(editions.setImage);
  const { location } = useLocationTracking();
  const [tempCoordinate, setTempCoordinate] = useState<LatLng | null>(null);
  const [tokenInput, setTokenInput] = useState("");
  const { send: wsSend, connected: wsConnected } = useWebSocket("ws://172.20.10.8:8081", tokenInput);


  useEffect(() => {
    if (!projectHook.project) return;    
    projectHook.setGeometries(projectHook.project.geometries);
    const points = projectHook.project.geometries.flatMap((geometry) => geometry.points);
    const markersProject = points.map((point) => (
    { coordinate: {latitude: point.lat, longitude: point.lon}, title: point.name, description: point.comment, id: point.id, imageUri: point.photos[0]}));
    markers.setMarkers(prev => [...prev, ...markersProject]);
    projectHook.setGeometries(projectHook.project.geometries);

  }, [projectHook.project]);

  // location is provided by useLocationTracking
  useEffect(() => {
    if (!location) return;
    // placeholder: any logic that should run when location becomes available
  }, [location]);


  const handleSendData = () => {
    const markersSend  = markers.markers;
    if (!wsConnected) {
      Alert.alert("⚠️ Erreur", "WebSocket non connecté. Vérifiez votre réseau et votre token.");
      return;
    }

    if (markersSend.length === 0) {
      Alert.alert("ℹ️ Info", "Aucun point d'intérêt à envoyer.");
      return;
    }

    console.log("📡 Envoi de tous les markers...");

    markersSend.forEach((m) => {
      const payload = {
        operation: "create_poi",
        poi: {
          name: m.title,
          address: "",
          lat: m.coordinate.latitude,
          lon: m.coordinate.longitude,
          comment: m.description,
          photos: m.imageUri ? [m.imageUri] : [],
          orderIndex: null,
        },
        equipmentTypeId: 1,
      };

      wsSend(payload);
      console.log("📤 Point envoyé :", payload);
    });

    modals.setConnectionModalVisible(false);
    Toast.show({
      text1: "✅ Points envoyés avec succès !",
    });
  };


  if (!location) return <View style={styles.center} />;

  return (
    <View style={{ flex: 1 }}>
      <Map
        setTempCoordinate={setTempCoordinate}
        markers={markers}
        modals={modals}
        editions={editions}
        location={location}
      />
      { !modals.modalListPointsVisible && 
        <TouchableOpacity style={styles.mapBarPoint} onPress={()=>modals.setModalListPointsVisible(true)}>
          <FontAwesome6 style={{left: 8}} name="bars" size={35} color="#D9D9D9" />
        </TouchableOpacity> 
      }
      <ScannQrCode project={projectHook}/>
      <ListModal modals={modals} markers={markers}/>
      <MarkerInputModal location={location} modals={modals} markers={markers} editions={editions} image={image} tempCoordinate={tempCoordinate} />
      <ConnectionModal modals={modals} tokenInput={tokenInput} setTokenInput={setTokenInput} wsConnected={wsConnected} markers={markers.markers} handleSendData={handleSendData} />
      <Toast />
      { projectHook.geometries && (
        <Polygon
          coordinates={projectHook.geometries[0].data.coordinates[0]}
          strokeColor="#737373"
          fillColor="#C997EA80"
          strokeWidth={2}
        />)}

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,

  },
  mapBarPoint: {
    top: 30,
    backgroundColor: "rgba(132, 127, 127, 1)",
    position: "absolute",
    width: "100%"
  },
  center: 
  { 
    flex: 1, 
    justifyContent: "center", 
    alignItems: "center" 
  },


});