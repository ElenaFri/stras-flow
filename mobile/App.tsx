import React, { useEffect, useRef, useState } from "react";
import { View, StyleSheet, Alert, Button, Image, TouchableOpacity, Modal, TextInput, Text } from "react-native";
import MapView, { MapPressEvent, Marker, Region } from "react-native-maps";
import * as Location from "expo-location";
import Entypo from '@expo/vector-icons/Entypo';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import Toast from 'react-native-toast-message';
import PlusButton from './src/components/PlusButton'
import Map from './src/components/Map'
 
export default function App() {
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

  if (!location) return <View style={styles.center} />;

  return (
    <View style={{ flex: 1 }}>
      <TouchableOpacity style={styles.mapBarPoint} onPress={()=>setModalBarVisible(!modalBarVisible)}>
        <FontAwesome6 style={{left: 8}} name="bars" size={35} color="#D9D9D9" />
      </TouchableOpacity>

      <Map location={location} addPoint={addPoint} setAddPoint={setAddPoint} />
      <PlusButton onPress={showToast}/>
      <Toast position="bottom"/>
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
    padding: 10 
  },
});
