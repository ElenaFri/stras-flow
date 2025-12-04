import { StyleSheet, View, Modal, TouchableOpacity, Text, Image, Button, TextInput, } from "react-native";
import { MarkerType } from "../types";
import { ModalType } from "../hooks/useModals";

interface MarkerInputModalProps {
  modals: ModalType;
  tokenInput: string;
  wsConnected: boolean;
  markers: MarkerType[];  
  setTokenInput(value: string): void;
  handleSendData(): void
}

export const ConnectionModal = ({ modals, tokenInput, setTokenInput, wsConnected, markers, handleSendData }: MarkerInputModalProps) => {
    return (
      <Modal
        visible={modals.connectionModalVisible}
        animationType="slide"
        transparent={true}
    >
        <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
                <Text style={{ fontWeight: "bold", fontSize: 18, marginBottom: 15 }}>Connexion au serveur</Text>

                <Text style={styles.titleModal}>Instructions</Text>
                <Text style={{ marginLeft: 5, marginBottom: 10, color: "#555" }}>
                    Vous devez être connecté au bon réseau Wi-Fi pour envoyer les données au serveur.
                </Text>

                <Text style={styles.titleModal}>Token de connexion</Text>
                <TextInput
                    placeholder="Entrez votre token"
                    value={tokenInput}
                    onChangeText={setTokenInput}
                    style={styles.input}
                />

                <View style={{ marginTop: 15, padding: 10, backgroundColor: "#F0F0F0", borderRadius: 5 }}>
                    <Text style={{ fontSize: 12, color: "#555" }}>
                        <Text style={{ fontWeight: "bold" }}>État:</Text> {wsConnected ? "🟢 Connecté" : "🔴 Déconnecté"}
                    </Text>
                    <Text style={{ fontSize: 12, color: "#555", marginTop: 5 }}>
                        <Text style={{ fontWeight: "bold" }}>Points à envoyer:</Text> {markers.length}
                    </Text>
                </View>

                <View style={{ flexDirection: "row", marginTop: 20, justifyContent: "flex-end" }}>
                    <TouchableOpacity
                        style={{
                            borderWidth: 0.5,
                            borderColor: "#333",
                            borderRadius: 5,
                            paddingVertical: 8,
                            paddingHorizontal: 15,
                        }}
                        onPress={() => modals.setConnectionModalVisible(false)}
                    >
                        <Text style={{ color: "black", fontWeight: "bold" }}>Annuler</Text>
                    </TouchableOpacity>
                    <View style={{ width: 20 }} />

                    <TouchableOpacity
                        style={{
                            borderWidth: 0.5,
                            backgroundColor: wsConnected ? "#8A33A6" : "#CCC",
                            borderColor: wsConnected ? "#8A33A6" : "#CCC",
                            borderRadius: 5,
                            paddingVertical: 8,
                            paddingHorizontal: 15,
                        }}
                        onPress={handleSendData}
                        disabled={!wsConnected}
                    >
                        <Text style={{ color: "white", fontWeight: "bold" }}>Envoyer</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
      </Modal>

    )
}


const styles = StyleSheet.create({
  viewButton: {
    flexDirection: "row", marginTop: 20, justifyContent: "flex-end"
  },
  img: {
    width: 120,
    height: 120,
    marginTop: 15,
    alignSelf: "center",
    borderRadius: 10,
  },
  annulerButton: {
    borderWidth: 0.5,
    borderColor: "#333",
    borderRadius: 5,
    paddingVertical: 8,
    paddingHorizontal: 15
  },
  textAnnuler: {
    color: "black",
    fontWeight: "bold"
  },
  validerButton: {
    borderWidth: 0.5,
    backgroundColor: "#8A33A6",
    borderColor: "#8A33A6",
    borderRadius: 5,
    paddingVertical: 8,
    paddingHorizontal: 15
  },
  textValider: {
    color: "white",
    fontWeight: "bold"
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
    padding: 10,
    marginBottom: 10,
    marginLeft: 5,
    marginRight: 5
  },
  titleModal: {
    fontWeight: "bold",
    fontSize: 15,
    marginTop: 10,
    marginLeft: 5,
    marginBottom: 5
  }
})