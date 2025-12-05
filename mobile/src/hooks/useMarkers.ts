import { useState } from "react";
import { MarkerType } from "../types";
import Toast from "react-native-toast-message";

export type MarkersType = 
{
    markers: MarkerType[];
    setMarkers: React.Dispatch<React.SetStateAction<MarkerType[]>>;
    addPoint: boolean;
    setAddPoint: React.Dispatch<React.SetStateAction<boolean>>;
    showToast: () => void;
}

export function useMarkers(): MarkersType
{ 
  const [addPoint, setAddPoint] = useState(false);
  const [markers, setMarkers] = useState<MarkerType[]>([]);
  const showToast = () => 
  {
    setAddPoint(!addPoint)
    Toast.show(
    {
      text1: 'Cliquer sur la map pour ajouter un point d`intérêt',
    });
  }
  return { markers, setMarkers, addPoint, setAddPoint, showToast };
};