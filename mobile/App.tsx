import { StyleSheet, Image, View, TouchableOpacity } from 'react-native';
import { useState } from 'react';
import MapView, {  PROVIDER_GOOGLE , Marker} from 'react-native-maps';
import Entypo from '@expo/vector-icons/Entypo';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';

export default function App() {
  
  const [markers, setMarkers] = useState([]);
  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.mapBarPoint}>
        <FontAwesome6 style={{left: 8}} name="bars" size={35} color="#D9D9D9" />
      </TouchableOpacity>
      <MapView 
        style={styles.mapView} 
        provider={PROVIDER_GOOGLE}
        region={{
          latitude: 48.5298966,
          longitude: 7.7326741,
          latitudeDelta: 0.015,
          longitudeDelta: 0.0121
        }}
        onPress={e => {
          const newCoordinate = { 
            latitude: e.nativeEvent.coordinate.latitude, 
            longitude: e.nativeEvent.coordinate.longitude 
          };
          setMarkers([...markers, newCoordinate]);
        }}
      >
        {markers.map((coordinate,i)=> <Marker key={i} draggable onDragEnd={e => {coordinate ={ 
            latitude: e.nativeEvent.coordinate.latitude, 
            longitude: e.nativeEvent.coordinate.longitude 
          };}} coordinate={coordinate} >
            <Image style={styles.markerImage}source={require("./assets/carte.png")}/>
          </Marker>)}
      </MapView>
      <TouchableOpacity style={styles.mapButton}>
        <Entypo name="circle-with-plus" size={24} color="blue" />
      </TouchableOpacity>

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
  }
});

