import { MarkerType } from "../types";
import { MarkersType } from "./useMarkers";
import { LatLng } from "react-native-maps";
import { EditionFormType } from "./useEditionForm";
import { ModalType } from "./useModals";

interface useMarkerCreationProps
{
    markers: MarkersType;
    tempCoordinate: LatLng;
    editions: EditionFormType;
    location: LatLng;
}

export const useMarkerCreation = ({location, markers, tempCoordinate, editions: editionForm} : useMarkerCreationProps) => 
{
    if (!location || !tempCoordinate) return;
    const newMarker: MarkerType =
    {
        coordinate: tempCoordinate,
        title: editionForm.title,
        description: editionForm.description,
        imageUri: editionForm.image,
        id: Date.now(),
    };

    markers.setMarkers(prev => [...prev, newMarker]);
    editionForm.resetEdition();
};