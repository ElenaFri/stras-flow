import {
  StyleSheet,
  View,
  Modal,
  TouchableOpacity,
  Text,
  TextInput,
} from "react-native";
import { MarkerType } from "../types";
import { ModalType } from "../hooks/useModals";

interface MarkerInputModalProps {
  modals: ModalType;
  markers: MarkerType[];
  handleSendData(): void;
}

export const ConnectionModal = ({
  modals,
  markers,
  handleSendData,
}: MarkerInputModalProps) => {
  return (
    <Modal
      visible={modals.connectionModalVisible}
      animationType="slide"
      transparent={true}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <Text style={styles.titleMain}>Connexion serveur</Text>

          <Text style={styles.titleModal}>Instructions</Text>
          <Text style={styles.infoText}>
            Scannez d'abord les QR codes (SENS 1 puis SENS 2).
            Ensuite, envoyez les points collectés au serveur du PC.
          </Text>

          <View style={styles.statusBox}>
            <Text style={styles.statusText}>
              <Text style={{ fontWeight: "bold" }}>État :</Text> 🟢 Prêt à envoyer
            </Text>

            <Text style={styles.statusText}>
              <Text style={{ fontWeight: "bold" }}>Points à envoyer :</Text>{" "}
              {markers.length}
            </Text>
          </View>

          {/* BOUTONS */}
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => modals.setConnectionModalVisible(false)}
            >
              <Text style={styles.cancelText}>Annuler</Text>
            </TouchableOpacity>

            <View style={{ width: 20 }} />

            <TouchableOpacity
              style={styles.sendButton}
              onPress={handleSendData}    // ← ACTIVÉ EN PERMANENCE
            >
              <Text style={styles.sendText}>Envoyer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },

  modalContent: {
    width: 300,
    backgroundColor: "white",
    padding: 20,
    borderRadius: 10,
  },

  titleMain: {
    fontWeight: "bold",
    fontSize: 18,
    marginBottom: 15,
  },

  titleModal: {
    fontWeight: "bold",
    fontSize: 15,
    marginTop: 10,
    marginBottom: 5,
  },

  infoText: {
    marginLeft: 5,
    marginBottom: 10,
    color: "#555",
  },

  statusBox: {
    marginTop: 15,
    padding: 10,
    backgroundColor: "#F0F0F0",
    borderRadius: 5,
  },

  statusText: {
    fontSize: 12,
    color: "#555",
    marginBottom: 5,
  },

  buttonRow: {
    flexDirection: "row",
    marginTop: 20,
    justifyContent: "flex-end",
  },

  cancelButton: {
    borderWidth: 0.5,
    borderColor: "#333",
    borderRadius: 5,
    paddingVertical: 8,
    paddingHorizontal: 15,
  },

  cancelText: {
    color: "black",
    fontWeight: "bold",
  },

  sendButton: {
    backgroundColor: "#8A33A6",
    borderColor: "#8A33A6",
    borderWidth: 0.5,
    borderRadius: 5,
    paddingVertical: 8,
    paddingHorizontal: 15,
  },

  sendText: {
    color: "white",
    fontWeight: "bold",
  },
});
