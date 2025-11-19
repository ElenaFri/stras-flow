import React, { useEffect, useRef, useState } from "react";
import { View, StyleSheet, Alert, Button, Image, TouchableOpacity, Modal, TextInput, Text } from "react-native";
import MapView, { Marker, Region } from "react-native-maps";
import * as Location from "expo-location";
import Entypo from '@expo/vector-icons/Entypo';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import Toast from 'react-native-toast-message';


export default function App() {
  const mapRef = useRef<MapView>(null);
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [text, setText] = useState("");
  const [markers, setMarkers] = useState([]);

  const showToast = () => {
    Toast.show({
      text1: 'Cliquer sur la map pour ajouter un point d`intérêt',
    });
  }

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
      <TouchableOpacity style={styles.mapBarPoint}>
        <FontAwesome6 style={{left: 8}} name="bars" size={35} color="#D9D9D9" />
      </TouchableOpacity>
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
        onPress={e => {
          const newCoordinate = { 
            latitude: e.nativeEvent.coordinate.latitude, 
            longitude: e.nativeEvent.coordinate.longitude 
          };
          setMarkers([...markers, newCoordinate]);
        }}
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

        {markers.map((coordinate,i)=> <Marker key={i} draggable onDragEnd={e => {coordinate ={ 
            latitude: e.nativeEvent.coordinate.latitude, 
            longitude: e.nativeEvent.coordinate.longitude 
          };}} coordinate={coordinate} >
            <Image style={styles.markerImage}source={require("./assets/carte.png")}/>
          </Marker>)}

      </MapView>

      <View style={styles.recenterButton}>
        <Button title="Recentrer" onPress={recenter} />
      </View>
      <TouchableOpacity style={styles.plusButton} onPress={showToast}>
        <Entypo name="circle-with-plus" size={24} color="blue" />
      </TouchableOpacity>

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
