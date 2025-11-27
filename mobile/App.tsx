import React, { useEffect, useState } from "react";
import { FlatList, View, StyleSheet, Alert, Button, TouchableOpacity, Modal, TextInput, Text, Image } from "react-native";
import { Entypo } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import Toast from "react-native-toast-message";
import Map from "./src/components/Map";
import { FontAwesome6 } from "@expo/vector-icons";
import { useLocationTracking } from "./src/hooks/useLocationTracking";
import { useWebSocket } from "./src/hooks/useWebSocket";
import type { MarkerType } from "./src/types";


export default function App() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [textTitre, setTextTitre] = useState("");
  const [textDescription, setTextDescription] = useState("");
  const [markers, setMarkers] = useState<MarkerType[]>([]);
  const { location } = useLocationTracking();
  const [modalBarVisible, setModalBarVisible] = useState(false);
  const [addPoint, setAddPoint] = useState(false);
  const [tempCoordinate, setTempCoordinate] = useState<{latitude: number, longitude: number} | null>(null);
  const [connectionModalVisible, setConnectionModalVisible] = useState(false);
  const [tokenInput, setTokenInput] = useState("");
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingMarkerId, setEditingMarkerId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editImage, setEditImage] = useState<string | null>(null);

  const { send: wsSend, connected: wsConnected } = useWebSocket("ws://172.20.10.8:8081", tokenInput);



  const showToast = () => 
  {
    setAddPoint(!addPoint)
    Toast.show(
    {
      text1: 'Cliquer sur la map pour ajouter un point d`intérêt',
    });
  }

  // location is provided by useLocationTracking
  useEffect(() => {
    if (!location) return;
    // placeholder: any logic that should run when location becomes available
  }, [location]);






  const handleValidate = () => {
  if (!location || !tempCoordinate) return;

  const newMarker: MarkerType = {
    coordinate: tempCoordinate,
    title: textTitre,
    description: textDescription,
    imageUri: selectedImage,
    id: Date.now(),
  };

  setMarkers(prev => [...prev, newMarker]);
  setTextTitre("");
  setTextDescription("");
  setSelectedImage(null);
  setModalVisible(false);
};

  const handleConnectionPress = () => {
    setConnectionModalVisible(true);
  };

  const handleSendData = () => {
    if (!wsConnected) {
      Alert.alert("⚠️ Erreur", "WebSocket non connecté. Vérifiez votre réseau et votre token.");
      return;
    }

    if (markers.length === 0) {
      Alert.alert("ℹ️ Info", "Aucun point d'intérêt à envoyer.");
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

      wsSend(payload);
      console.log("📤 Point envoyé :", payload);
    });

    setConnectionModalVisible(false);
    Toast.show({
      text1: "✅ Points envoyés avec succès !",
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

  const openEditModal = (markerId: number) => {
    const marker = markers.find(m => m.id === markerId);
    if (marker) {
      setEditingMarkerId(markerId);
      setEditTitle(marker.title);
      setEditDescription(marker.description);
      setEditImage(marker.imageUri);
      setEditModalVisible(true);
    }
  };

  const handleSaveEdit = () => {
    if (!editingMarkerId) return;

    setMarkers(prev =>
      prev.map(m =>
        m.id === editingMarkerId
          ? { ...m, title: editTitle, description: editDescription, imageUri: editImage }
          : m
      )
    );

    setEditModalVisible(false);
    setEditingMarkerId(null);
    setEditTitle("");
    setEditDescription("");
    setEditImage(null);
    Toast.show({
      text1: "✅ Point modifié avec succès !",
    });
  };

  const handleDeleteMarker = (markerId: number) => {
    Alert.alert(
      "Supprimer le point",
      "Êtes-vous sûr de vouloir supprimer ce point ?",
      [
        { text: "Annuler", onPress: () => {} },
        {
          text: "Supprimer",
          onPress: () => {
            setMarkers(prev => prev.filter(m => m.id !== markerId));
            Toast.show({
              text1: "🗑️ Point supprimé",
            });
          },
          style: "destructive",
        },
      ]
    );
  };

  if (!location) return <View style={styles.center} />;

  return (
    <View style={{ flex: 1 }}>

      <Map
        setTempCoordinate={setTempCoordinate}
        markers={markers}
        setMarkers={setMarkers}
        setModalVisible={setModalVisible}
        location={location}
        addPoint={addPoint}
        setAddPoint={setAddPoint}
        onSendMarkers={handleConnectionPress}
        onToggleAddPoint={showToast}
        onEditMarker={openEditModal}
        onDeleteMarker={handleDeleteMarker}
      />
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

      {/* connection and add buttons moved inside Map component */}

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={{ fontWeight: "bold", fontSize: 18, marginBottom: 10 }}>Nouveau point</Text>
            {/* Afficher les coordonnées du point (où est le clique) */}
            <Text>{tempCoordinate ? `${tempCoordinate.latitude}, ${tempCoordinate.longitude}` : ""}</Text>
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
      <Modal
        visible={connectionModalVisible}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={{ fontWeight: "bold", fontSize: 18, marginBottom: 15 }}>Connexion au serveur</Text>
            
            <Text style={styles.titleModal}>Instructions</Text>
            <Text style={{ marginLeft: 5, marginBottom: 10, color: "#555" }}>
              Vous devez être connecté au bon réseau Wi-Fi pour envoyer les données au serveur.
            </Text>

            <Text style={styles.titleModal}>Token de connexion</Text>
            <TextInput
              placeholder="Entrez votre token"
              value={tokenInput}
              onChangeText={setTokenInput}
              style={styles.input}
            />

            <View style={{ marginTop: 15, padding: 10, backgroundColor: "#F0F0F0", borderRadius: 5 }}>
              <Text style={{ fontSize: 12, color: "#555" }}>
                <Text style={{ fontWeight: "bold" }}>État:</Text> {wsConnected ? "🟢 Connecté" : "🔴 Déconnecté"}
              </Text>
              <Text style={{ fontSize: 12, color: "#555", marginTop: 5 }}>
                <Text style={{ fontWeight: "bold" }}>Points à envoyer:</Text> {markers.length}
              </Text>
            </View>

            <View style={{ flexDirection: "row", marginTop: 20, justifyContent: "flex-end" }}>
              <TouchableOpacity
                style={{
                  borderWidth: 0.5,
                  borderColor: "#333",
                  borderRadius: 5,
                  paddingVertical: 8,
                  paddingHorizontal: 15,
                }}
                onPress={() => setConnectionModalVisible(false)}
              >
                <Text style={{ color: "black", fontWeight: "bold" }}>Annuler</Text>
              </TouchableOpacity>
              <View style={{ width: 20 }} />

              <TouchableOpacity
                style={{
                  borderWidth: 0.5,
                  backgroundColor: wsConnected ? "#8A33A6" : "#CCC",
                  borderColor: wsConnected ? "#8A33A6" : "#CCC",
                  borderRadius: 5,
                  paddingVertical: 8,
                  paddingHorizontal: 15,
                }}
                onPress={handleSendData}
                disabled={!wsConnected}
              >
                <Text style={{ color: "white", fontWeight: "bold" }}>Envoyer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <Modal
        visible={editModalVisible}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={{ fontWeight: "bold", fontSize: 18, marginBottom: 10 }}>Modifier le point</Text>
            
            <Text style={styles.titleModal}>Titre</Text>
            <TextInput
              placeholder="Titre"
              value={editTitle}
              onChangeText={setEditTitle}
              style={styles.input}
            />
            
            <Text style={styles.titleModal}>Description</Text>
            <TextInput
              placeholder="Description"
              value={editDescription}
              onChangeText={setEditDescription}
              style={styles.input}
            />
            
            <Text style={styles.titleModal}>Photo</Text>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Button title="Galerie" onPress={pickImage} />
              <Button title="Caméra" onPress={takePhoto} />
            </View>

            {editImage && (
              <Image
                source={{ uri: editImage }}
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
              <TouchableOpacity
                style={{
                  borderWidth: 0.5,
                  borderColor: "#333",
                  borderRadius: 5,
                  paddingVertical: 8,
                  paddingHorizontal: 15,
                }}
                onPress={() => {
                  setEditModalVisible(false);
                  setEditingMarkerId(null);
                  setEditTitle("");
                  setEditDescription("");
                  setEditImage(null);
                }}
              >
                <Text style={{ color: "black", fontWeight: "bold" }}>Annuler</Text>
              </TouchableOpacity>
              <View style={{ width: 20 }} />

              <TouchableOpacity
                style={{
                  borderWidth: 0.5,
                  backgroundColor: "#8A33A6",
                  borderColor: "#8A33A6",
                  borderRadius: 5,
                  paddingVertical: 8,
                  paddingHorizontal: 15,
                }}
                onPress={handleSaveEdit}
              >
                <Text style={{ color: "white", fontWeight: "bold" }}>Enregistrer</Text>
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
