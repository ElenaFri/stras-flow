import { StyleSheet, View, Modal, TouchableOpacity, Text, Image, } from "react-native";
import { Ionicons } from '@expo/vector-icons';
import { EditionFormType } from "../hooks/useEditionForm";
import { MarkersType } from "../hooks/useMarkers";

interface MarkerModalProps {
    editions : EditionFormType
    markers: MarkersType
}

export const MarkerModal = ({ markers, editions }: MarkerModalProps) => {

    const { markerId, setMarkerId } = editions;
    const marker = markers.markers.find(m => m.id === markerId)
    return (
        <Modal
            visible={markerId !== null}
            animationType="slide"
            transparent={true}
        >
            <View style={styles.modalContainer}>
                <View style={styles.markerModalContent}>
                    {/* Croix de fermeture en haut à droite */}
                    <TouchableOpacity style={styles.closeButton} onPress={() => setMarkerId(null)}                   >
                        <Ionicons name="close" size={28} color="#333" />
                    </TouchableOpacity>

                    {marker && (
                    <>
                        <Text style={{ fontWeight: "bold", fontSize: 18, marginBottom: 15 }}>
                            {marker.title}
                        </Text>

                        <Text style={styles.titleModal}>Coordonnées</Text>
                        <Text style={{ marginLeft: 5, marginBottom: 10, fontSize: 12 }}>
                            {marker.coordinate?.latitude.toFixed(6)}, {marker.coordinate?.longitude.toFixed(6)}
                        </Text>

                        <Text style={styles.titleModal}>Description</Text>
                        <Text style={{ marginLeft: 5, marginBottom: 10 }}>
                            {marker.description}
                        </Text>

                        {marker.imageUri && (
                            <>
                                <Text style={styles.titleModal}>Photo</Text>
                                <Image
                                    source={{ uri: marker.imageUri || "" }}
                                    style={{
                                        width: 150,
                                        height: 100,
                                        marginTop: 5,
                                        alignSelf: "center",
                                        borderRadius: 8,
                                    }}
                                />
                            </>
                        )}

                        <View style={{ flexDirection: "row", marginTop: 20, justifyContent: "space-around" }}>
                            {/*
                            <TouchableOpacity
                                style={{
                                    backgroundColor: "#8A33A6",
                                    paddingVertical: 10,
                                    paddingHorizontal: 20,
                                    borderRadius: 5,
                                }}
                                onPress={() => {
                                    editions.openEditModal(marker.id);
                                    editions.setMarkerId(null);
                                }}
                            >
                                <Text style={{ color: "white", fontWeight: "bold" }}>Modifier</Text>
                            </TouchableOpacity>
                            */}

                            <TouchableOpacity
                                style={{
                                    backgroundColor: "#D9534F",
                                    paddingVertical: 10,
                                    paddingHorizontal: 20,
                                    borderRadius: 5,
                                }}
                                onPress={() => {
                                    editions.deleteMarker(marker.id);
                                    editions.setMarkerId(null);
                                }}
                            >
                                <Text style={{ color: "white", fontWeight: "bold" }}>Supprimer</Text>
                            </TouchableOpacity>
                        </View>
                    </>
                    )}
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "rgba(0,0,0,0.5)",
    },
    markerModalContent: {
        width: 300,
        backgroundColor: "white",
        padding: 20,
        borderRadius: 10,
    },
    titleModal: {
        fontWeight: "bold",
        fontSize: 14,
        marginTop: 10,
        marginBottom: 5,
    },
    closeButton: {
        position: "absolute",
        top: 5,
        right: 5,
        padding: 15,
        borderRadius: 20,
    },
});