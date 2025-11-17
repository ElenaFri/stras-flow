import { StyleSheet, Image, View, TouchableOpacity } from 'react-native';
import { useState } from 'react';
import MapView, {  PROVIDER_GOOGLE , Marker} from 'react-native-maps';
import Entypo from '@expo/vector-icons/Entypo';

export default function App() {
  
  const [markers, setMarkers] = useState([]);
  return (
    <View style={styles.container}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,

  },
  mapView: {
    flex: 1,
    alignContent: "center",
  },
  markerImage: {
  width: 35,
  height: 35
  }
});

