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
  const [scannedData, setScannedData] = useState<string | null>(null);

  const handlePressScan = async () => {
    setScannedData(null); // Reset
    if (!isPermissionGranted) {
      const perm = await requestPermission();
      if (perm.granted) {
        setCameraVisible(true);
      }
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
            onBarcodeScanned={({ data }) => {
              // Éviter les scans multiples du même QR code
              if (scannedData === data) return;
              setScannedData(data);
              setCameraVisible(false);

              // Traiter le QR code de manière asynchrone
              (async () => {
                try {
                  // 1. Détection d'un événement (PC → mobile)
                  if (data.includes("/event/")) {
                    const event = await getEventForMobile(data);
                    project.setProject(event);
                    const totalTeams = event.teams?.length || 0;
                    const firstTeam = event.teams[0];
                    const totalPlannings = firstTeam?.plannings?.length || 0;
                    let totalGlobalActions = 0;
                        event.teams?.forEach(team => {
                            team.plannings?.forEach(planning => {
                                totalGlobalActions += planning.actions?.length || 0;
                            });
    });
                    // Construction du message de debug
                    const debugMsg = [
                        `✅ Événement : ${event.title}`,
                        `📍 Géométries : ${event.geometries.length}`,
                        `👥 Équipes : ${totalTeams}`,
                        totalTeams > 0 ? `📅 Plannings (Team 1) : ${totalPlannings}` : "",
                        totalPlannings > 0 ? `🛠 TOTAL Actions  : ${totalGlobalActions}` : "",
                        totalGlobalActions > 0 ? `📦 Premier matos : ${firstTeam.plannings[0].actions[0].equipment?.type?.name}` : "❌ Aucun équipement trouvé"
                        ].filter(line => line !== "").join("\n");
                    alert(`Événement "${event.title}" chargé avec succès !\n${event.geometries.length} géométrie(s)`);
                    alert(debugMsg);
                    return;
                  }

                  // 2. Détection d'un projet (ancien format)
                  if (data.includes("/project/")) {
                    const prj = await getOneProject(data);
                    project.setProject(prj);
                    alert(`Projet "${prj.name}" chargé avec succès !`);
                    return;
                  }

                  // 3. Détection d'une URL de sync (mobile → PC)
                  if (data.includes("/sync")) {
                    setSyncUrl(data);
                    modals.setConnectionModalVisible(true);
                    return;
                  }

                  // QR code non reconnu
                  alert(`QR code non reconnu : ${data}`);
                } catch (e: any) {
                  alert(`Erreur : ${e.message || e.toString()}`);
                }
              })();
            }}
          />

          <Overlay />
          <TouchableOpacity 
                        style={styles.closeButton} 
                        onPress={() => {
                          setCameraVisible(false);
                          setIsScanning(false);
                        }}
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