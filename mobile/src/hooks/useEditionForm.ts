import { useState } from "react";
import { Alert } from "react-native";
import Toast from "react-native-toast-message";
import { MarkerType } from "../types";
import { ModalType } from "./useModals";

interface UseEditionProps 
{
    markers: MarkerType[];
    setMarkers: React.Dispatch<React.SetStateAction<MarkerType[]>>;
    modals: ModalType
}

export type EditionFormType =
{
    markerId: number | null;
    setMarkerId: React.Dispatch<React.SetStateAction<number | null>>;
    title: string;
    setTitle: React.Dispatch<React.SetStateAction<string>>;
    description: string;
    setDescription: React.Dispatch<React.SetStateAction<string>>;
    image: string | null;
    setImage: React.Dispatch<React.SetStateAction<string | null>>;
    resetEdition: () => void;
    openEditModal: (markerId: number) => void;
    saveEdit: () => void;
    deleteMarker: (markerId: number) => void;
}

export function useEdition({markers, setMarkers, modals}: UseEditionProps) : EditionFormType 
{
    const [markerId, setMarkerId] = useState<number | null>(null);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [image, setImage] = useState<string | null>(null);

    const openEditModal = (markerId: number) => 
    {
        const marker = markers.find(m => m.id === markerId);
        if (marker) 
        {
            setMarkerId(markerId);
            setTitle(marker.title);
            setDescription(marker.description);
            setImage(marker.imageUri);
            modals.setEditModalVisible(true);
        }
    };

    const handleSaveEdit = () => 
    {
        if (!markerId) return;

        setMarkers(prev =>
            prev.map(m =>
            m.id === markerId
                ? { ...m, title: title, description: description, imageUri: image }
                : m
            )
        );

        modals.setEditModalVisible(false);
        setMarkerId(null);
        setTitle("");
        setDescription("");
        setImage(null);
        Toast.show({
            text1: "✅ Point modifié avec succès !",
        });
    };

    const deleteMarker = (markerId: number) => 
    {
        Alert.alert("Supprimer le point", "Êtes-vous sûr de vouloir supprimer ce point ?",
            [
            { text: "Annuler", onPress: () => {} },
            {
                text: "Supprimer",
                onPress: () => {
                    setMarkers(prev => prev.filter(m => m.id !== markerId));
                    resetEdition()
                    Toast.show({
                        text1: "🗑️ Point supprimé",
                    });
                },
                style: "destructive",
            },
            ]
        );
    };

    const resetEdition = () =>
    {
        setMarkerId(null);
        setTitle("");
        setDescription("");
        setImage(null);
        modals.setModalVisible(false);
    };

    return {
        markerId,
        setMarkerId,
        title,
        setTitle,
        description,
        setDescription,
        image,
        setImage,
        resetEdition,
        openEditModal,
        saveEdit: handleSaveEdit,
        deleteMarker,
    };
};