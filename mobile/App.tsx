import React, { useEffect, useRef, useState } from "react";
import { View, StyleSheet, Alert, Button, TouchableOpacity, Modal, TextInput, Text } from "react-native";
import MapView, { Marker, Region } from "react-native-maps";
import * as Location from "expo-location";
import { Ionicons } from "@expo/vector-icons";

export default function App() {
  const mapRef = useRef<MapView>(null);
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [text, setText] = useState("");
  const [markers, setMarkers] = useState<{ coordinate: { latitude: number; longitude: number }; title: string; id: number }[]>([]);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission refusée", "Impossible d'accéder à la localisation");
        return;
      }

      Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Highest, distanceInterval: 5 },
        (loc) => {
          if (!loc?.coords) return;
          const { latitude, longitude } = loc.coords;
          setLocation({ latitude, longitude });
        }
      );
    })();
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
      title: text,
      id: Date.now(),
    };

    setMarkers([...markers, newMarker]);
    setText("");
    setModalVisible(false);
  };



  if (!location) return <View style={styles.center} />;

  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={mapRef}
        style={styles.map}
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

        {markers.map((m) => (
          <Marker
            key={m.id}
            coordinate={m.coordinate}
            title={m.title}
          />
        ))}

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
        {/*La partie formulaire ne marche pas encore bien*/}
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={{ fontWeight: "bold", fontSize: 18, marginBottom: 10 }}>Mon formulaire</Text>
            <TextInput
              placeholder="Entrez le titre du marker"
              value={text}
              onChangeText={setText}
              style={styles.input}
            />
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
  map: { flex: 1 },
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
    padding: 10 
  },

});
