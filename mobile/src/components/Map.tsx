import { useRef, useState, useEffect } from "react";
import { View, StyleSheet, Alert, Button, Image, TouchableOpacity, Modal, TextInput, Text } from "react-native";
import MapView, { MapPressEvent, Marker } from "react-native-maps";

interface MapProps
{
    location: { latitude: number; longitude: number },
    addPoint: boolean,
    setAddPoint(value: boolean): void,
}

const Map = ({location, addPoint, setAddPoint}: MapProps) => 
{
    const mapRef = useRef<MapView>(null);
    const [markers, setMarkers] = useState([]);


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

    const handlePressMap = (e: MapPressEvent) =>
    {
        if(addPoint)
        {
          const newCoordinate = { 
            latitude: e.nativeEvent.coordinate.latitude, 
            longitude: e.nativeEvent.coordinate.longitude 
          };
          setMarkers([...markers, newCoordinate]);
          setAddPoint(false);
        }
    }

    return(
    <>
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
        onPress={(e) => {handlePressMap(e)}}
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

        {markers.map((coordinate,i)=> 
          <Marker key={i} draggable onDragEnd={e => {coordinate ={ 
            latitude: e.nativeEvent.coordinate.latitude, 
            longitude: e.nativeEvent.coordinate.longitude 
          };}} coordinate={coordinate} >
            <Image style={styles.markerImage}source={require("../../assets/carte.png")}/>
          </Marker>)}

      </MapView>
            <View style={styles.recenterButton}>
              <Button title="Recentrer" onPress={recenter} />
            </View>
     </> 
     )
}

const styles = StyleSheet.create({
  mapView: {
    flex: 1,
    marginTop: 31,
    width: "100%"
  },
  markerImage: {
    width: 35,
    height: 35
  },
  recenterButton: {
    position: "absolute",
    bottom: 40,
    left: 30,
    backgroundColor: "white",
    borderRadius: 5,
    padding: 5,
  }
})

export default Map;
