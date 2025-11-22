import { useRef, useState, useEffect } from "react";

export function useMapInitialization() {
    const mapRef = useRef<HTMLDivElement>(null);
    const [loading, setLoading] = useState(true);
    const [loadingProgress, setLoadingProgress] = useState(0);
    const [mapInstance, setMapInstance] = useState<any>(null);
    const leafletRef = useRef<any>(null);
    const tileLayerRef = useRef<any>(null);

    return {
        mapRef,
        loading,
        setLoading,
        loadingProgress,
        setLoadingProgress,
        mapInstance,
        setMapInstance,
        leafletRef,
        tileLayerRef
    };
}
