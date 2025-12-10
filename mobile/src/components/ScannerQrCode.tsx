import { useCameraPermissions, CameraView } from "expo-camera";
import { View, TouchableOpacity, StyleSheet, Alert } from "react-native";
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Overlay } from "./Overlay";
import { useState } from "react";
import { getOneProject } from "../api";
import { UseProjectReturn } from "../hooks/useProject";

interface ScannQrCodeProps {
    project: UseProjectReturn
}

export const ScannQrCode = ({project}: ScannQrCodeProps) => {
    const [permission, requestPermission] = useCameraPermissions();
    const isPermissionGranted = permission?.granted;
    const [cameraVisible, setCameraVisible] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    const handlePressScan = async () => {
        console.log("Demande du scan...");
        if (!isPermissionGranted) {
            console.log("Permission non accordée, demande en cours...");
            const perm = await requestPermission();
            console.log("Permission obtenue ?", perm.granted);
            if (perm.granted) {
                setCameraVisible(true);
                setIsProcessing(false);
            }
        } else {
            console.log("Permission déjà accordée");
            setCameraVisible(true);
            setIsProcessing(false);
        }
    }

    const handleBarCodeScanned = async ({ data }: { data: string }) => {
        // PROTECTION : Bloque les scans multiples
        if (isProcessing) {
            console.log("⏳ Scan ignoré : traitement en cours...");
            return;
        }
        
        setIsProcessing(true);
        
        console.log("✅ QR Code scanné :", data);

        // Ferme la caméra immédiatement
        setCameraVisible(false);

        // Vérifie que la donnée scannée est une URL
        if (!data.startsWith("http")) {
            Alert.alert("Erreur", `QR Code invalide : ${data}`);
            console.warn("QR Code reçu mais ce n'est pas une URL :", data);
            return;
        }

        try {
            console.log("Récupération du projet depuis l'API...");
            const prj = await getOneProject(data);

            if (prj && prj.geometries && prj.geometries.length > 0) {
                project.setProject(prj);
                project.setGeometries(prj.geometries);
                // Récupère les POI des géométries
                const pois = prj.geometries.flatMap(g => g.points ?? []);

                project.setPois(pois);

                const poiMarkers = pois.map(p => ({
                    id: p.id,
                    coordinate: {
                        latitude: p.lat,
                        longitude: p.lon
                    },
                    title: p.name ?? "POI",
                    description: p.comment ?? "",
                    imageUri: null
                }));

                // Ajoute ces markers au state existant
                markers.setMarkers(prev => ({
                    ...prev,
                    markers: [...prev.markers, ...poiMarkers]
                }));

                console.log("Markers créés:", poiMarkers);

                
                console.log("Projet mis à jour avec succès :", prj);
                console.log("Geometries chargées :", prj.geometries);
                
                Alert.alert("Succès", `Projet "${prj.name}" chargé avec ${prj.geometries.length} zone(s) !`);
                
                // Log du premier point pour debug
                const firstGeo = prj.geometries[0];
                if (firstGeo?.data?.coordinates?.[0]?.[0]) {
                    const firstPoint = firstGeo.data.coordinates[0][0]; // [lon, lat]
                    console.log("Premier point :", { latitude: firstPoint[1], longitude: firstPoint[0] });
                }
            } else {
                console.warn("Aucune géométrie reçue de l'API pour l'URL :", data);
                Alert.alert("Attention", "Le projet ne contient aucune géométrie.");
            }
        } catch (e: any) {
            console.error("Erreur récupération projet :", e);
            Alert.alert("Erreur", `Impossible de charger le projet : ${e.message || e}`);
        } finally {
            // Réactive les scans après 2 secondes
            setTimeout(() => {
                setIsProcessing(false);
            }, 2000);
        }
    };

    return (
        <View style={styles.container}>
            <TouchableOpacity style={styles.qrCodeButton} onPress={handlePressScan}>
                <MaterialCommunityIcons name="qrcode-scan" size={50} color="#8A33A6"  />
            </TouchableOpacity>
            {cameraVisible && 
                <View style={StyleSheet.absoluteFillObject}>
                    <CameraView
                        style={StyleSheet.absoluteFillObject}
                        facing="back"
                        onBarcodeScanned={handleBarCodeScanned}
                    />
                    <Overlay/>
                    <TouchableOpacity 
                        style={styles.closeButton} 
                        onPress={() => setCameraVisible(false)}
                    >
                        <MaterialCommunityIcons name="close" size={40} color="white" />
                    </TouchableOpacity>
                </View>
            }
        </View>
    );
}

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