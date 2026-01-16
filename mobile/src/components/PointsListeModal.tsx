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
  onPointPress?: (point: any) => void;
}


export const ListModal = ({modals, markers, slideAnim, onPointPress}: MarkerInputModalProps) => 
{
  if (!modals.modalListPointsVisible) return null;

  const handleItemPress = (item: any) => {
    if (onPointPress) {
      onPointPress({
        lat: item.coordinate.latitude,
        lon: item.coordinate.longitude,
      });
    }
    modals.setModalListPointsVisible(false);
  };

  return(
    <>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => modals.setModalListPointsVisible(false)}>
        <View style={{ flex: 1 }} />
      </TouchableOpacity>

      <Animated.View
        style={[
          styles.sidePanel,
          { transform: [{ translateX: slideAnim }] },
        ]}
      >
        <TouchableOpacity
          onPress={() => modals.setModalListPointsVisible(false)}
          style={styles.mapCloseButton}
        >
          <Entypo name="cross" size={24} color="black" />
        </TouchableOpacity>

        <Text style={{ fontWeight: "bold", fontSize: 18, marginBottom: 15, alignSelf: "center" }}>Liste des points</Text>
        <FlatList
          data={[...markers.markers]}
          keyExtractor={(m) => m.id.toString()}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.pointItem}
              onPress={() => handleItemPress(item)}
            >
              <Text style={styles.pointTitle}>{item.title}</Text>
              {item.description && (
                <Text style={styles.pointDescription}>{item.description}</Text>
              )}
            </TouchableOpacity>
          )}
        />
      </Animated.View>


    </>
        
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
    position: "absolute",
    top: 20,
    right: 20,
    zIndex: 10,
  },
  /**
   * Bouton du menu hamburger (coin en haut à gauche)
   * Affiche l'icône des barres pour ouvrir le panneau de la liste des markers
   * Positionné en absolu en haut de l'écran
   */
  mapBarPoint: {
    position: "absolute",
    top: 35,
    left: 20,
    backgroundColor: "#C997EA",
    padding: 8,
    borderRadius: 8
  },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  sidePanel: {
    position: "absolute",
    left: 0,
    top: 50,
    bottom: 0,
    width: 200,
    backgroundColor: "#C997EAE6",
    paddingTop: 60,
    paddingHorizontal: 20,
    height: "90%",
  },
  pointItem: {
    padding: 12,
    marginBottom: 10,
    backgroundColor: "#f3f3f3",
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: "#8A33A6",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  pointTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  pointDescription: {
    fontSize: 12,
    color: "#666",
    marginTop: 4,
  },

})