import React, { useEffect, useState } from "react";
import { View, StyleSheet, Alert, TouchableOpacity } from "react-native";
import Toast from "react-native-toast-message";
import { Map } from "./src/components/Map";
import { FontAwesome6 } from "@expo/vector-icons";
import { useLocationTracking } from "./src/hooks/useLocationTracking";
import { useWebSocket } from "./src/hooks/useWebSocket";
import { LatLng } from "react-native-maps";
import { useModals } from "./src/hooks/useModals";
import { useMarkers } from "./src/hooks/useMarkers";
import { useEdition } from "./src/hooks/useEditionForm";
import { MarkerInputModal } from "./src/components/MarkerInputModal";
import { useImage } from "./src/hooks/useImage";
import { ListModal } from "./src/components/PointsListeModal";
import { ConnectionModal } from "./src/components/ConnectionModal";
import { useProject } from "./src/hooks/useProject";
import { ScannQrCode } from "./src/components/ScannerQrCode";

export default function App() {
  const modals = useModals();
  const projectHook = useProject();
  const markers = useMarkers();
  const editions = useEdition({
    markers: markers.markers,
    setMarkers: markers.setMarkers,
    modals,
  });

  const image = useImage(editions.setImage);
  const { location } = useLocationTracking();

  const [tempCoordinate, setTempCoordinate] = useState<LatLng | null>(null);
  const [tokenInput, setTokenInput] = useState("");

  const { send: wsSend, connected: wsConnected } = useWebSocket(
    "ws://172.20.10.8:8081",
    tokenInput
  );

  // -----------------------------------------------------------
  // Chargement d’un projet depuis le QR Code
  // -----------------------------------------------------------
  useEffect(() => {
    const project = projectHook.project;
  
    if (!project || !project.geometries) return;
  
    // update geometries safely
    projectHook.setGeometries(project.geometries);
  
    // all POI of the project
    const allPoints = project.geometries.flatMap((g) => g.points || []);
  
    const markersProject = allPoints.map((point) => ({
      coordinate: { latitude: point.lat, longitude: point.lon },
      title: point.name,
      description: point.comment,
      id: point.id,
      imageUri: point.photos?.[0] ?? null,
    }));
  
    // 🚨 IMPORTANT : remplacer, ne pas empiler !
    markers.setMarkers(markersProject);
  
  }, [projectHook.project]);
  

  // -----------------------------------------------------------
  // Envoi des markers au serveur via WebSocket
  // -----------------------------------------------------------
  const handleSendData = () => {
    const markersSend = markers.markers;

    if (!wsConnected) {
      Alert.alert("⚠️ Erreur", "WebSocket non connecté.");
      return;
    }

    if (markersSend.length === 0) {
      Alert.alert("ℹ️ Info", "Aucun point d'intérêt à envoyer.");
      return;
    }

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
    Toast.show({ text1: "✅ Points envoyés avec succès !" });
  };

  // -----------------------------------------------------------
  // Pas de géoloc encore → écran vide
  // -----------------------------------------------------------
  if (!location) return <View style={styles.center} />;

  return (
    <View style={{ flex: 1 }}>
      <Map
        setTempCoordinate={setTempCoordinate}
        markers={markers}
        modals={modals}
        editions={editions}
        location={location}
        geometries={projectHook.geometries} // <-- essentiel !
      />

      {!modals.modalListPointsVisible && (
        <TouchableOpacity
          style={styles.mapBarPoint}
          onPress={() => modals.setModalListPointsVisible(true)}
        >
          <FontAwesome6
            style={{ left: 8 }}
            name="bars"
            size={35}
            color="#D9D9D9"
          />
        </TouchableOpacity>
      )}

      <ScannQrCode project={projectHook} />

      <ListModal modals={modals} markers={markers} />

      <MarkerInputModal
        location={location}
        modals={modals}
        markers={markers}
        editions={editions}
        image={image}
        tempCoordinate={tempCoordinate}
      />

      <ConnectionModal
        modals={modals}
        tokenInput={tokenInput}
        setTokenInput={setTokenInput}
        wsConnected={wsConnected}
        markers={markers.markers}
        handleSendData={handleSendData}
      />

      <Toast />
    </View>
  );
}

const styles = StyleSheet.create({
  mapBarPoint: {
    top: 30,
    backgroundColor: "rgba(132, 127, 127, 1)",
    position: "absolute",
    width: "100%",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
