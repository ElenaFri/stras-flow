import React, { useEffect, useRef, useState } from "react";
import { View, StyleSheet, Alert, Button, TouchableOpacity, Modal, TextInput, Text, Image } from "react-native";
import MapView, { Marker, Region, Callout } from "react-native-maps";
import * as Location from "expo-location";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import Toast from "react-native-toast-message";

export default function App() {
  const mapRef = useRef<MapView>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [textTitre, setTextTitre] = useState("");
  const [textDescription, setTextDescription] = useState("");
  const [markers, setMarkers] = useState<{ coordinate: { latitude: number; longitude: number }; title: string; description: string; id: number; imageUri: string }[]>([]);
  const [location, setLocation] = useState<{ latitude: number; longitude: number }>(null);
  const [modalBarVisible, setModalBarVisible] = useState(false);
  const [addPoint, setAddPoint] = useState(false);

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

  const recenter = () => {
    if (!location || !mapRef.current) return;
    mapRef.current.animateToRegion(
      {
        latitude: location.latitude,
        longitude: location.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      },
      500
    );
  };

  const handlePlusPress = () => {
    setModalVisible(true);
  };

  const handleValidate = () => {
    if (!location) return;

    const newMarker = {
      coordinate: location,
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
      <MapView
        ref={mapRef}
        style={styles.mapView}
        initialRegion={{
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
        showsUserLocation={false}
      >
        <Marker coordinate={location}>
          <View style={{
            width: 20,
            height: 20,
            borderRadius: 10,
            backgroundColor: "blue",
            borderWidth: 2,
            borderColor: "white"
          }} />
        </Marker>

       {markers.map((m) => {
          return (
            <Marker
              key={m.id}
              coordinate={m.coordinate}
              title={m.title}
              pinColor="red"
            >
              <Callout>
                <View style={{ width: 220, padding: 10 }}>
                  <Text style={{ fontWeight: "bold", fontSize: 16, marginBottom: 10}}>{m.title}</Text>
                  <Text style={{ marginLeft: 5, marginBottom: 10}}>{m.coordinate.latitude+", "+m.coordinate.longitude}</Text>
                  <Text style={{ width: 200, marginLeft: 5, marginBottom: 10 }}>{m.description}</Text>
                  {m.imageUri && (
                    <Image source={{ uri: m.imageUri }} style={{ width: 180, height: 100, marginTop: 5, alignSelf:'center', borderRadius: 8 }} />
                  )}
                </View>
              </Callout>
            </Marker>
          );
        })}

      </MapView>

      <View style={styles.recenterButton}>
        <Button title="Recentrer" onPress={recenter} />
      </View>

      <TouchableOpacity style={styles.plusButton} onPress={handlePlusPress}>
        <Ionicons name="add-circle" size={60} color="blue" />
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
              <Button title="Annuler" onPress={() => setModalVisible(false)} />
              <View style={{ width: 20 }} />
              <Button title="Valider" onPress={handleValidate} />
            </View>
          </View>
        </View>
      </Modal>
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
    backgroundColor: "#847F7F"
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
  }

});
