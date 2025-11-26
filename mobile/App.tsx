import React, { useEffect, useRef, useState } from "react";
import { FlatList,View, StyleSheet, Alert, Button, TouchableOpacity, Modal, TextInput, Text, Image } from "react-native";
import * as Location from "expo-location";
import { Entypo, Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import Toast from "react-native-toast-message";
import Map from "./src/components/Map";
import {FontAwesome6} from "@expo/vector-icons"


export default function App() {
  const wsRef = useRef<WebSocket | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [textTitre, setTextTitre] = useState("");
  const [textDescription, setTextDescription] = useState("");
  const [markers, setMarkers] = useState<{ coordinate: { latitude: number; longitude: number }; title: string; description: string; id: number; imageUri: string }[]>([]);
  const [location, setLocation] = useState<{ latitude: number; longitude: number }>(null);
  const [modalBarVisible, setModalBarVisible] = useState(false);
  const [addPoint, setAddPoint] = useState(false);
  const [tempCoordinate, setTempCoordinate] = useState<{latitude: number, longitude: number} | null>(null);

  const TOKEN = "b3b22c78e0a0e8482964df5f0e544fb2";

// --- Initialisation WebSocket ---
useEffect(() => {
  let ws: WebSocket;

  const connect = () => {
    // On passe le token dans l'URL comme dans ton HTML
    ws = new WebSocket(`ws://172.20.10.14:8081?token=${TOKEN}`);

    ws.onopen = () => {
      console.log("✅ Connecté au WebSocket !");
      wsRef.current = ws;
    };

    ws.onmessage = (event) => {
      console.log("📩 Message reçu :", event.data);
    };

    ws.onerror = (err) => {
      console.log("❌ Erreur WebSocket :", err);
    };

    ws.onclose = () => {
      console.log("ℹ️ WebSocket fermé");
    };
  };

  connect();
}, []);



  const showToast = () => 
  {
    setAddPoint(!addPoint)
    Toast.show(
    {
      text1: 'Cliquer sur la map pour ajouter un point d`intérêt',
    });
  }

  useEffect(() => {
  let subscription: any = null;

  async function startTracking() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission refusée", "Impossible d'accéder à la localisation");
      return;
    }

    subscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 1000,      // mise à jour toutes les 1s
        distanceInterval: 1,     // ou tous les 1m de déplacement
      },
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      }
    );
  }

  startTracking();

  return () => {
    if (subscription) subscription.remove();
  };
}, []);






  const handleValidate = () => {
  if (!location) return;

  const newMarker = {
    coordinate: tempCoordinate,
    title: textTitre,
    description: textDescription,
    imageUri: selectedImage,
    id: Date.now(),
  };

  setMarkers([...markers, newMarker]);
  setTextTitre("");
  setTextDescription("");
  setSelectedImage(null);
  setModalVisible(false);
};

  const handleConnectionPress = () => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      console.log("⚠️ WebSocket non prêt !");
      return;
    }

    console.log("📡 Envoi de tous les markers...");

    markers.forEach((m) => {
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

      wsRef.current.send(JSON.stringify(payload));
      console.log("📤 Point envoyé :", payload);
    });
  };

  async function pickImage() {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0].uri);
    }
  }

  async function takePhoto() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      alert("Permission caméra refusée !");
      return;
    }

    let result = await ImagePicker.launchCameraAsync({
      quality: 1,
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0].uri);
    }
  }

  const handleEditMarker = (id: number) => {
    Alert.alert("Modifier le point", `Modifier le point avec l'ID : ${id}`);
  }

  if (!location) return <View style={styles.center} />;

  return (
    <View style={{ flex: 1 }}>

      <Map setTempCoordinate={setTempCoordinate} markers={markers} setMarkers={setMarkers} setModalVisible={setModalVisible} location={location} addPoint={addPoint} setAddPoint={setAddPoint} />
      <Modal visible={modalBarVisible} 
             animationType="slide" 
             transparent={true} > 
             <View style={styles.modalBarContainer}>
              <TouchableOpacity style={styles.mapCloseButton} onPress={()=>setModalBarVisible(false)}> 
                <Entypo style={{left: 8}} name="cross" size={35} color="#D9D9D9" /> 
              </TouchableOpacity>
              <FlatList              
                data = {markers}
                keyExtractor={marker => marker.id.toString()}
                renderItem={({item}) => (
                  <View style={styles.item}>
                        <Text style={{ fontWeight: 'bold' }}>{item.title}</Text>
                  </View>)}
                  ItemSeparatorComponent={() => (
                    <View style={{borderBottomWidth: 1, }} />
                  )}
              />
             </View>           
      </Modal>

      { !modalBarVisible && 
        <TouchableOpacity style={styles.mapBarPoint} onPress={()=>setModalBarVisible(true)}>
          <FontAwesome6 style={{left: 8}} name="bars" size={35} color="#D9D9D9" />
        </TouchableOpacity> 
      }

      <TouchableOpacity style={styles.connectionButton} onPress={handleConnectionPress}>
        <Ionicons name="wifi" size={60} color="#D8B51E" />
      </TouchableOpacity>
      <TouchableOpacity style={styles.plusButton} onPress={showToast}>
        <Ionicons name="add-circle" size={60} color="#D8B51E" />
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={{ fontWeight: "bold", fontSize: 18, marginBottom: 10 }}>Nouveau point</Text>
            <Text style={styles.titleModal}>Coordonnées</Text>
            {/* Afficher les coordonnées du point (où est le clique) */}
            <Text style={styles.titleModal}>Titre</Text>
            <TextInput
              placeholder="Titre"
              value={textTitre}
              onChangeText={setTextTitre}
              style={styles.input}
            />
            <Text style={styles.titleModal}>Description</Text>
            <TextInput
              placeholder="Description"
              value={textDescription}
              onChangeText={setTextDescription}
              style={styles.input}
            />
            <Text style={styles.titleModal}>Photo</Text>

              <View style={{ flexDirection: "row", gap: 10 }}>
                <Button title="Galerie" onPress={pickImage} />
                <Button title="Caméra" onPress={takePhoto} />
              </View>

              {selectedImage && (
                <Image
                  source={{ uri: selectedImage }}
                  style={{
                    width: 120,
                    height: 120,
                    marginTop: 15,
                    alignSelf: "center",
                    borderRadius: 10,
                  }}
                />
              )}
            <View style={{ flexDirection: "row", marginTop: 20, justifyContent: "flex-end" }}>
              <TouchableOpacity style={{
                borderWidth: 0.5,
                borderColor: "#333",
                borderRadius: 5,
                paddingVertical: 8,
                paddingHorizontal: 15
              }} 
              onPress={() => setModalVisible(false)}>
                <Text style={{ color: "black", fontWeight: "bold" }}>Annuler</Text>
              </TouchableOpacity>
              <View style={{ width: 20 }} />
              
              <TouchableOpacity style={{
                borderWidth: 0.5,
                backgroundColor: "#8A33A6",
                borderColor: "#8A33A6",
                borderRadius: 5,
                paddingVertical: 8,
                paddingHorizontal: 15
              }} 
              onPress={() => handleValidate()}>
                <Text style={{ color: "white", fontWeight: "bold" }}>Valider</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <Toast/>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,

  },
  mapView: {
    flex: 1,
    marginTop: 31,
    width: "100%"
  },
  markerImage: {
    width: 35,
    height: 35
  },
  mapButton: {
    position: "absolute",
    bottom: 30,      
    right: 20,      
    padding: 12,
  },
  mapBarPoint: {
    top: 30,
    backgroundColor: "rgba(132, 127, 127, 1)",
    position: "absolute",
    width: "100%"
  },
    center: { flex: 1, justifyContent: "center", alignItems: "center" },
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
  recenterButton: {
    position: "absolute",
    bottom: 45,
    left: 30,
    backgroundColor: "#C997EA",
    borderRadius: 5,
    padding: 10,
  },
  modalContainer: { 
    flex: 1, 
    justifyContent: "center", 
    alignItems: "center", 
    backgroundColor: "rgba(0,0,0,0.5)" 
  },
  modalContent: { 
    width: 300, 
    backgroundColor: "white", 
    padding: 20, 
    borderRadius: 10 
  },
  input: { 
    borderWidth: 1, 
    borderColor: "gray", 
    borderRadius: 5, 
    padding: 10,
    marginBottom: 10,
    marginLeft: 5,
    marginRight: 5
  },
  titleModal: {
    fontWeight: "bold", 
    fontSize: 15,
    marginTop: 10,
    marginLeft: 5,
    marginBottom: 5
  },
  modalBarContainer: {
      top: 50,
      justifyContent: "center", 
      alignItems: "center", 
      backgroundColor: "rgba(132, 127, 127, 0.8)" ,
      width: 120, 
      height: "90%",
      padding: 20, 
      borderRadius: 10    
  },
  item: {
    padding: 10,
    alignItems: 'center',
  },
  mapCloseButton: {
    top: -52,
    left: 0,
    width: 360,
    backgroundColor: "rgba(132, 127, 127, 1)",
    position: "absolute",
  }
});
