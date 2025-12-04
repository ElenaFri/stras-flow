import { StyleSheet, View, Modal, TouchableOpacity, Text, Image, Button, TextInput, FlatList, } from "react-native";
import { LatLng } from "react-native-maps";
import { MarkerType } from "../types";
import { Entypo } from "@expo/vector-icons";
import { ModalType } from "../hooks/useModals";
import { MarkersType } from "../hooks/useMarkers";

interface MarkerInputModalProps {
  modals: ModalType;
  markers: MarkersType;  
}


export const ListModal = ({modals, markers}: MarkerInputModalProps) => 
{
  return(
    <Modal visible={modals.modalListPointsVisible} 
          animationType="slide" 
          transparent={true} > 
          <View style={styles.modalBarContainer}>
            <TouchableOpacity style={styles.mapCloseButton} onPress={()=>modals.setModalListPointsVisible(false)}> 
              <Entypo style={{left: 8}} name="cross" size={35} color="#D9D9D9" /> 
            </TouchableOpacity>
            <FlatList              
              data = {markers.markers}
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
  )
}

const styles = StyleSheet.create({
  modalBarContainer: 
  {
    top: 50,
    justifyContent: "center", 
    alignItems: "center", 
    backgroundColor: "rgba(132, 127, 127, 0.8)" ,
    width: 120, 
    height: "90%",
    padding: 20, 
    borderRadius: 10    
  },
  item: 
  {
    padding: 10,
    alignItems: 'center',
  },
  mapCloseButton: 
  {
    top: -52,
    left: 0,
    width: 360,
    backgroundColor: "rgba(132, 127, 127, 1)",
    position: "absolute",
  }
})