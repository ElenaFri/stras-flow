import React, { useEffect, useState } from "react";
import { View, StyleSheet, Alert, Button, TouchableOpacity, Modal, TextInput, Text, Image } from "react-native";
import * as Location from "expo-location";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import Toast from "react-native-toast-message";
import Map from "./src/components/Map";
import {FontAwesome6} from "@expo/vector-icons"
import Entypo from '@expo/vector-icons/Entypo';

export default function App() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [textTitre, setTextTitre] = useState("");
  const [textDescription, setTextDescription] = useState("");
  const [markers, setMarkers] = useState<{ coordinate: { latitude: number; longitude: number }; title: string; description: string; id: number; imageUri: string }[]>([]);
  const [location, setLocation] = useState<{ latitude: number; longitude: number }>(null);
  const [modalBarVisible, setModalBarVisible] = useState(false);
  const [addPoint, setAddPoint] = useState(false);
  const [tempCoordinate, setTempCoordinate] = useState<{latitude: number, longitude: number} | null>(null);

  const showToast = () => 
  {
    setAddPoint(!addPoint)
    Toast.show(
    {
      text1: 'Cliquer sur la map pour ajouter un point d`intérêt',
    });
  }

  useEffect(() => 
  {
    async function loadLocation()
    {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") 
      {
        Alert.alert("Permission refusée", "Impossible d'accéder à la localisation");
        return;
      }
      let position = await Location.getCurrentPositionAsync({accuracy: Location.Accuracy.Highest });
      setLocation(position.coords);
    }
    loadLocation();
  }, []);





  const handleValidate = () => {
    if (!tempCoordinate) return;

    const newMarker = {
      coordinate: tempCoordinate,
      title: textTitre,
      description : textDescription,
      imageUri: selectedImage,
      id: Date.now(),
    };

    setMarkers([...markers, newMarker]);
    setTextTitre("");
    setTextDescription("");
    setSelectedImage(null);
    setModalVisible(false);
    setTempCoordinate(null);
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

      { !modalBarVisible && 
        <TouchableOpacity style={styles.mapBarPoint} onPress={()=>setModalBarVisible(true)}>
          <FontAwesome6 style={{left: 8}} name="bars" size={35} color="#D9D9D9" />
        </TouchableOpacity>
      }
      <Modal
        visible={modalBarVisible}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalBarContainer}>
              <TouchableOpacity style={styles.mapBarPoint} onPress={() => setModalBarVisible(false)}>
                <Entypo style={{ left: 8 }} name="cross" size={35} color="#D9D9D9" />
              </TouchableOpacity>
        </View>
        

      </Modal>


      <TouchableOpacity style={styles.plusButton} onPress={showToast}>
        <Ionicons name="add-circle" size={35} color="blue" />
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
            <View style={{ flexDirection: "row", marginTop: 20 }}>
              <Button title="Annuler" onPress={() => {setModalVisible(false); setTempCoordinate(null)}} />
              <View style={{ width: 20 }} />
              <Button title="Valider" onPress={handleValidate} />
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
    bottom: 30,      // où tu veux
    right: 20,       // où tu veux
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
  recenterButton: {
    position: "absolute",
    bottom: 40,
    left: 30,
    backgroundColor: "white",
    borderRadius: 5,
    padding: 5,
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
      top: 80,
      flex: 1, 
      justifyContent: "center", 
      alignItems: "center", 
      backgroundColor: "rgba(132, 127, 127, 0.5)" ,
      width: 120, 
      padding: 20, 
      borderRadius: 10    
  }

});
