// expo-camera fournit le scan de QR code via onBarcodeScanned
import { useCameraPermissions, CameraView } from "expo-camera";
import { View, TouchableOpacity, StyleSheet } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Overlay } from "./Overlay";
import { useState } from "react";
import { getOneProject, getEventForMobile } from "../api";
import { UseProjectReturn } from "../hooks/useProject";
import { ModalType } from "../hooks/useModals";

interface ScannQrCodeProps {
  project: UseProjectReturn;
  setSyncUrl: (url: string) => void;
  modals: ModalType;              // <<< AJOUT IMPORTANT
}

export const ScannQrCode = ({ project, setSyncUrl, modals }: ScannQrCodeProps) => {
  const [permission, requestPermission] = useCameraPermissions();
  const isPermissionGranted = permission?.granted;
  const [cameraVisible, setCameraVisible] = useState(false);

  const handlePressScan = async () => {
    if (!isPermissionGranted) {
      const perm = await requestPermission();
      if (perm.granted) setCameraVisible(true);
    } else {
      setCameraVisible(true);
    }
  };

  return (
    <View style={styles.container}>
      
      {/* Bouton QR */}
      <TouchableOpacity style={styles.qrCodeButton} onPress={handlePressScan}>
        <MaterialCommunityIcons name="qrcode-scan" size={50} color="#8A33A6" />
      </TouchableOpacity>

      {/* Caméra */}
      {cameraVisible && (
        <View style={StyleSheet.absoluteFillObject}>
          
          <CameraView
            style={StyleSheet.absoluteFillObject}
            facing="back"
            onBarcodeScanned={async ({ data }) => {

              console.log("📸 QR SCANNED:", data);

              // 1. Détection d'un événement (PC → mobile)
              if (data.includes("/event/")) {
                console.log("📥 Événement détecté → téléchargement…");
                try {
                  const event = await getEventForMobile(data);
                  project.setProject(event);
                  console.log("✅ Événement chargé sur mobile !");
                } catch (e) {
                  console.log("❌ Erreur chargement événement :", e);
                }
              }

              // 2. Détection d'un projet (ancien format)
              else if (data.includes("/project/")) {
                console.log("📥 Projet détecté → téléchargement…");
                try {
                  const prj = await getOneProject(data);
                  project.setProject(prj);
                  console.log("✅ Projet chargé sur mobile !");
                } catch (e) {
                  console.log("❌ Erreur chargement projet :", e);
                }
              }

              // 3. Détection d'une URL de sync (mobile → PC)
              else if (data.includes("/sync")) {
                console.log("🔗 SYNC URL détectée:", data);
                setSyncUrl(data);

                
                modals.setConnectionModalVisible(true);

                console.log("📤 Modal d’envoi ouvert !");
              }

              setCameraVisible(false);
            }}
          />

          <Overlay />
          <TouchableOpacity 
                        style={styles.closeButton} 
                        onPress={() => setCameraVisible(false)}
                    >
                        <MaterialCommunityIcons name="close" size={40} color="white" />
                    </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        width: '100%',
        height: '100%',
    },
    qrCodeButton: {
        position: "absolute",
        bottom: 120,
        right: 30,
    },
    closeButton: {
        position: "absolute",
        top: 50,
        right: 20,
        backgroundColor: 'rgba(0,0,0,0.5)',
        borderRadius: 25,
        padding: 10,
    }
});