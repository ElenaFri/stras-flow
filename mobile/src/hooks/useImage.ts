import * as ImagePicker from "expo-image-picker";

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
                quality: 1,
            });

        if (!result.canceled) {
            setImage(result.assets[0].uri);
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
            quality: 1,
        });

        if (!result.canceled) {
            setImage(result.assets[0].uri);
        }
    }
    return { pickImage, takePhoto };
} 