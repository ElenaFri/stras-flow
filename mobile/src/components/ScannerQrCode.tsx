import { useCameraPermissions, CameraView, PermissionResponse } from "expo-camera";
import { View, TouchableOpacity, StyleSheet } from "react-native";
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Overlay } from "./Overlay";
import { useState } from "react";
import { getOneProject } from "../api";
import { UseProjectReturn } from "../hooks/useProject";

interface ScannQrCodeProps
{
    project: UseProjectReturn
}

export const ScannQrCode = ({project}: ScannQrCodeProps) =>
{
    const [permission, requestPermission] = useCameraPermissions();
    const isPermissionGranted = permission?.granted;
    const [cameraVisible, setCameraVisible] = useState(false);
    
    const handlePressScan = async () =>
    {
        if(!isPermissionGranted)
        {
            const perm = await requestPermission();
            if(perm.granted)
            {
                setCameraVisible(true);
            }
        }
        else
        {
            setCameraVisible(true);
        }
    }

    return(
        <View style={styles.container}>
            <TouchableOpacity style={styles.qrCodeButton} onPress={handlePressScan}>
                <MaterialCommunityIcons name="qrcode-scan" size={60} color="#D8B51E"  />
            </TouchableOpacity>
            {cameraVisible && 
                <View style={StyleSheet.absoluteFillObject}>
                    <CameraView                
                        style={StyleSheet.absoluteFillObject}
                        facing="back"
                        onBarcodeScanned={async ({data}) => {
                            alert(`Vous avez bien reçu un évenement`);
                            const prj = await getOneProject(data);
                            project.setProject(prj);
                            setCameraVisible(false);
                        }}   
                    />
                    <Overlay/>
                </View>
            }
        </View>
    );
}


const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        width: '100%', 
        height: '100%'
    },
    qrCodeButton: {
        position: "absolute",
        bottom: 120,
        right: 100,
    }
})