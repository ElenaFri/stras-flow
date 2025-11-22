import { useRef } from "react";

export function useOSMData() {
    const localDatabase = useRef<any[]>([]);
    const osmFeaturesRef = useRef<any[]>([]);

    return {
        localDatabase,
        osmFeaturesRef
    };
}
