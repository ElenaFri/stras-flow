import { useState, useRef } from "react";

export function usePlacementMode() {
    const [isPlacementMode, setIsPlacementMode] = useState(false);
    const isPlacementModeRef = useRef<boolean>(isPlacementMode);

    return {
        isPlacementMode,
        setIsPlacementMode,
        isPlacementModeRef
    };
}
