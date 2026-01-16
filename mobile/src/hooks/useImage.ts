import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system";

interface useImageProps {
    setImage: React.Dispatch<React.SetStateAction<string>>
}

export type UseImageType = 
{
    pickImage(): Promise<void>;
    takePhoto(): Promise<void>;
}

export function useImage( setImage : React.Dispatch<React.SetStateAction<string>>)
{
    async function pickImage() {
        let result = await ImagePicker.launchImageLibraryAsync(
            {
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                quality: 0.7, // Réduire la qualité pour limiter la taille
                base64: true, // Obtenir la base64 directement
            });

        if (!result.canceled && result.assets[0].base64) {
            // Stocker au format data URI pour affichage local et envoi serveur
            const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
            setImage(base64Image);
        }
    }

    async function takePhoto()
    {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== "granted") {
            alert("Permission caméra refusée !");
            return;
        }

        let result = await ImagePicker.launchCameraAsync({
            quality: 0.7, // Réduire la qualité pour limiter la taille
            base64: true, // Obtenir la base64 directement
        });

        if (!result.canceled && result.assets[0].base64) {
            // Stocker au format data URI pour affichage local et envoi serveur
            const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
            setImage(base64Image);
        }
    }
    return { pickImage, takePhoto };
} 