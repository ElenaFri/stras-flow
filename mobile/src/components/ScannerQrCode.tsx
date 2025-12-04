import { useCameraPermissions, CameraView, PermissionResponse } from "expo-camera";
import { View, TouchableOpacity, StyleSheet } from "react-native";
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Overlay } from "./Overlay";
import { useState } from "react";

export const ScannQrCode = () =>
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
                <MaterialCommunityIcons name="qrcode-scan" size={50} color="#8A33A6"  />
            </TouchableOpacity>
            {cameraVisible && 
                <View style={StyleSheet.absoluteFillObject}>
                    <CameraView                
                        style={StyleSheet.absoluteFillObject}
                        facing="back"
                        onBarcodeScanned={({data}) => {alert(`Qr code scanné ${data}`); setCameraVisible(false)}}            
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