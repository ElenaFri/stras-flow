// mobile/App.tsx
import React, { useEffect, useState } from "react";
import { View, StyleSheet, Alert, TouchableOpacity } from "react-native";
import Toast from "react-native-toast-message";
import { Map } from "./src/components/Map";
import { FontAwesome6 } from "@expo/vector-icons";
import { useLocationTracking } from "./src/hooks/useLocationTracking";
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

  const [syncUrl, setSyncUrl] = useState<string | null>(null);
  const [tempCoordinate, setTempCoordinate] = useState<LatLng | null>(null);
  useEffect(() => {
    const project = projectHook.project;
    if (!project) return;

    projectHook.setGeometries(project.geometries);

    const allPoints = project.geometries.flatMap((g) => g.points || []);
    const markersProject = allPoints.map((point) => ({
      coordinate: { latitude: point.lat, longitude: point.lon },
      title: point.name,
      description: point.comment,
      id: point.id,
      imageUri: point.photos?.[0] ?? null,
    }));

    markers.setMarkers(markersProject);
  }, [projectHook.project]);

  const handleSendData = async () => {
    if (!syncUrl) {
      Alert.alert("Erreur", "Scannez d’abord le QR 'Recevoir les points'.");
      return;
    }
  
    const geometryId = projectHook.geometries[0]?.id;
    if (!geometryId) {
      Alert.alert("Erreur", "Aucune géométrie disponible.");
      return;
    }
  
    try {
      for (const m of markers.markers) {
        const payload = {
          operation: "create_poi",
          geometryId,
          equipmentTypes: [],
          poi: {
            name: m.title,
            lat: m.coordinate.latitude,
            lon: m.coordinate.longitude,
            comment: m.description,
            photos: m.imageUri ? [m.imageUri] : [],
            orderIndex: null,
          },
        };
  
        
        console.log("🚀 PRÊT À ENVOYER CE POINT AU BACK :", JSON.stringify(payload, null, 2));
  
        
        const response = await fetch(syncUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
  
        console.log("📬 RÉPONSE BACK :", await response.text());
      }
  
      Toast.show({ text1: "POI envoyés avec succès !" });
      modals.setConnectionModalVisible(false);
    } catch (err) {
      console.error("❌ Sync error:", err);
      Alert.alert("Erreur", "Impossible d’envoyer les points.");
    }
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
        geometries={projectHook.geometries}
      />

      <TouchableOpacity
        style={styles.mapBarPoint}
        onPress={() => modals.setModalListPointsVisible(true)}
      >
        <FontAwesome6 name="bars" size={35} color="#D9D9D9" />
      </TouchableOpacity>

      {/* SCANNER QR : sens 1 & sens 2 */}
      <ScannQrCode project={projectHook} setSyncUrl={setSyncUrl}  modals={modals} />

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
