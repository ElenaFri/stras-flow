import { StyleSheet, View, Modal, TouchableOpacity, Text, Image, Button, TextInput } from "react-native";
import { LatLng } from "react-native-maps";
import { MarkersType } from "../hooks/useMarkers";
import { EditionFormType } from "../hooks/useEditionForm";
import { ModalType } from "../hooks/useModals";
import { UseImageType } from "../hooks/useImage";
import { createMarker } from "../hooks/useMarkerCreation";

interface MarkerInputModalProps {
  editions: EditionFormType;
  markers: MarkersType;
  modals: ModalType;
  image: UseImageType;
  tempCoordinate: LatLng | null;
  location: LatLng;
  onSave?: () => void; // facultatif, utilisé pour la modification
}

export const MarkerInputModal = ({ location, modals, tempCoordinate, markers, editions, image, onSave }: MarkerInputModalProps) => {
  const handleSave = () => {
    if (onSave) {
      onSave(); // modification
    } else {
      createMarker({ markers, location, tempCoordinate, editions }); // création
    }
    modals.setModalVisible(false);
  };

  return (
    <Modal visible={modals.modalVisible} animationType="slide" transparent>
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <Text style={{ fontWeight: "bold", fontSize: 18, marginBottom: 10 }}>
            {onSave ? "Modifier le point" : "Nouveau point"}
          </Text>

          {/* Coordonnées */}
          <Text>{tempCoordinate ? `${tempCoordinate.latitude}, ${tempCoordinate.longitude}` : ""}</Text>

          <Text style={styles.titleModal}>Titre</Text>
          <TextInput
            placeholder="Titre"
            value={editions.title}
            onChangeText={editions.setTitle}
            style={styles.input}
          />

          <Text style={styles.titleModal}>Description</Text>
          <TextInput
            placeholder="Description"
            value={editions.description}
            onChangeText={editions.setDescription}
            style={styles.input}
          />

          <Text style={styles.titleModal}>Photo</Text>
          <View style={{ flexDirection: "row", gap: 10, marginBottom: 10 }}>
            <Button title="Galerie" onPress={image.pickImage} />
            <Button title="Caméra" onPress={image.takePhoto} />
          </View>

          {editions.image && <Image source={{ uri: editions.image }} style={styles.img} />}

          <View style={{ flexDirection: "row", marginTop: 20, justifyContent: "flex-end" }}>
            <TouchableOpacity style={styles.annulerButton} onPress={() => modals.setModalVisible(false)}>
              <Text style={styles.textAnnuler}>Annuler</Text>
            </TouchableOpacity>
            <View style={{ width: 20 }} />
            <TouchableOpacity style={styles.validerButton} onPress={handleSave}>
              <Text style={styles.textValider}>{onSave ? "Enregistrer" : "Valider"}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(0,0,0,0.5)" },
  modalContent: { width: 300, backgroundColor: "white", padding: 20, borderRadius: 10 },
  closeButton: { position: "absolute", top: 5, right: 5, padding: 15, borderRadius: 20 },
  titleModal: { fontWeight: "bold", fontSize: 15, marginTop: 10, marginLeft: 5, marginBottom: 5 },
  input: { borderWidth: 1, borderColor: "gray", borderRadius: 5, padding: 10, marginBottom: 10, marginLeft: 5, marginRight: 5 },
  img: { width: 120, height: 120, marginTop: 10, alignSelf: "center", borderRadius: 10 },
  annulerButton: { borderWidth: 0.5, borderColor: "#333", borderRadius: 5, paddingVertical: 8, paddingHorizontal: 15 },
  textAnnuler: { color: "black", fontWeight: "bold" },
  validerButton: { borderWidth: 0.5, backgroundColor: "#8A33A6", borderColor: "#8A33A6", borderRadius: 5, paddingVertical: 8, paddingHorizontal: 15 },
  textValider: { color: "white", fontWeight: "bold" },
});
