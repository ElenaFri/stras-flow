import { StyleSheet, View, Modal, TouchableOpacity, Text, Image, Button, TextInput, FlatList, Animated } from "react-native";
import { LatLng } from "react-native-maps";
import { MarkerType } from "../types";
import { Entypo } from "@expo/vector-icons";
import { ModalType } from "../hooks/useModals";
import { MarkersType } from "../hooks/useMarkers";

interface MarkerInputModalProps {
  modals: ModalType;
  markers: MarkersType;  
  slideAnim: Animated.Value;
}


export const ListModal = ({modals, markers, slideAnim}: MarkerInputModalProps) => 
{
  return(
    <Modal visible={modals.modalListPointsVisible} 
          animationType="slide" 
          transparent={true} > 
          <Animated.View 
            style={[
              styles.sidePanel,
              { transform: [{ translateX: slideAnim }] },
            ]}
          >
            <TouchableOpacity onPress={() => modals.setModalListPointsVisible(false)}>
              <Entypo name="cross" size={35} color="#D9D9D9" />
            </TouchableOpacity>

            <FlatList
              data={markers.markers}
              keyExtractor={(m) => m.id.toString()}
              renderItem={({ item }) => (
                <Text style={{ padding: 10, fontWeight: "bold" }}>{item.title}</Text>
              )}
            />
          </Animated.View>       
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
  },
  /**
   * Bouton du menu hamburger (coin en haut à gauche)
   * Affiche l'icône des barres pour ouvrir le panneau de la liste des markers
   * Positionné en absolu en haut de l'écran
   */
  mapBarPoint: {
    top: 31,
    backgroundColor: "#C997EAE6",
    position: "absolute",
    width: "100%",
  },
  sidePanel: {}
})