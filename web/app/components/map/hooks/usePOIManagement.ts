import { useState, useRef } from "react";
import type { POI, POIModal } from "../types";

export function usePOIManagement() {
    const [currentPOI, setCurrentPOI] = useState<POI | null>(null);
    const [poiModal, setPOIModal] = useState<POIModal>({
        isOpen: false,
        coordinates: null,
        name: "",
        address: "",
        comment: ""
    });
    const currentPOIRef = useRef<POI | null>(currentPOI);
    const currentPOIMarkerRef = useRef<any>(null);
    const poiMarkersRef = useRef<any[]>([]);

    return {
        currentPOI,
        setCurrentPOI,
        poiModal,
        setPOIModal,
        currentPOIRef,
        currentPOIMarkerRef,
        poiMarkersRef
    };
}
