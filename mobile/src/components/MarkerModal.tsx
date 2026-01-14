import { StyleSheet, View, Modal, TouchableOpacity, Text, Image, TextInput, Button } from "react-native";
import { Ionicons } from '@expo/vector-icons';
import { EditionFormType } from "../hooks/useEditionForm";
import { MarkersType } from "../hooks/useMarkers";
import { useState } from "react";

interface MarkerModalProps {
    editions: EditionFormType;
    markers: MarkersType;
}

export const MarkerModal = ({ markers, editions }: MarkerModalProps) => {
    const { markerId, setMarkerId, title, setTitle, description, setDescription, image, setImage, saveEdit } = editions;
    const [isEditing, setIsEditing] = useState(false);
    const marker = markers.markers.find(m => m.id === markerId);

    return (
        <>
        {/* Modal pour voir les infos du marker */}
        <Modal
            visible={markerId !== null}
            animationType="slide"
            transparent={true}
        >
            <View style={styles.modalContainer}>
                <View style={styles.modalContent}>
                    <TouchableOpacity style={styles.closeButton} onPress={() => setMarkerId(null)}>
                        <Ionicons name="close" size={28} color="#333" />
                    </TouchableOpacity>

                    {marker && (
                        <>
                        <Text style={{ fontWeight: "bold", fontSize: 18, marginBottom: 10 }}>{marker.title}</Text>

                        <Text style={styles.titleModal}>Coordonnées</Text>
                        <Text style={{ marginLeft: 5, marginBottom: 10, fontSize: 12 }}>
                            {marker.coordinate?.latitude.toFixed(6)}, {marker.coordinate?.longitude.toFixed(6)}
                        </Text>

                        <Text style={styles.titleModal}>Description</Text>
                        <Text style={{ marginLeft: 5, marginBottom: 10 }}>{marker.description}</Text>

                        {marker.imageUri && (
                            <>
                                <Text style={styles.titleModal}>Photo</Text>
                                <Image source={{ uri: marker.imageUri }} style={styles.img} />
                            </>
                        )}

                        <View style={{ flexDirection: "row", marginTop: 20, justifyContent: "space-around" }}>
                            <TouchableOpacity
                                style={styles.validerButton}
                                onPress={() => {
                                    setTitle(marker.title);
                                    setDescription(marker.description);
                                    setImage(marker.imageUri || null);
                                    setIsEditing(true);
                                    setMarkerId(null);
                                }}
                            >
                                <Text style={styles.textValider}>Modifier</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={{ ...styles.validerButton, backgroundColor: "#D9534F", borderColor: "#D9534F" }}
                                onPress={() => { editions.deleteMarker(marker.id); setMarkerId(null); }}
                            >
                                <Text style={styles.textValider}>Supprimer</Text>
                            </TouchableOpacity>
                        </View>
                        </>
                    )}
                </View>
            </View>
        </Modal>

        {/* Modal pour éditer le marker */}
        <Modal visible={isEditing} transparent animationType="slide">
            <View style={styles.modalContainer}>
                <View style={styles.modalContent}>
                    <TouchableOpacity style={styles.closeButton} onPress={() => setIsEditing(false)}>
                        <Ionicons name="close" size={28} color="#333" />
                    </TouchableOpacity>

                    <Text style={{ fontWeight: "bold", fontSize: 18, marginBottom: 10 }}>Éditer le point</Text>

                    <Text style={styles.titleModal}>Titre</Text>
                    <TextInput
                        placeholder="Titre"
                        value={title}
                        onChangeText={setTitle}
                        style={styles.input}
                    />

                    <Text style={styles.titleModal}>Description</Text>
                    <TextInput
                        placeholder="Description"
                        value={description}
                        onChangeText={setDescription}
                        style={styles.input}
                    />

                    <Text style={styles.titleModal}>Photo</Text>
                    <View style={{ flexDirection: "row", gap: 10 }}>
                        <Button title="Galerie" onPress={editions.pickImage} />
                        <Button title="Caméra" onPress={editions.takePhoto} />
                    </View>

                    {image && <Image source={{ uri: image }} style={styles.img} />}

                    <View style={{ flexDirection: "row", marginTop: 20, justifyContent: "flex-end" }}>
                        <TouchableOpacity style={styles.annulerButton} onPress={() => setIsEditing(false)}>
                            <Text style={styles.textAnnuler}>Annuler</Text>
                        </TouchableOpacity>
                        <View style={{ width: 20 }} />
                        <TouchableOpacity style={styles.validerButton} onPress={() => { saveEdit(); setIsEditing(false); }}>
                            <Text style={styles.textValider}>Enregistrer</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
        </>
    );
}

const styles = StyleSheet.create({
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
    titleModal: {
        fontWeight: "bold",
        fontSize: 15,
        marginTop: 10,
        marginLeft: 5,
        marginBottom: 5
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
    img: {
        width: 120,
        height: 120,
        marginTop: 15,
        alignSelf: "center",
        borderRadius: 10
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
    closeButton: {
        position: "absolute",
        top: 5,
        right: 5,
        padding: 15,
        borderRadius: 20
    }
});
