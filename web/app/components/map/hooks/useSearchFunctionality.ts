import { useState, useRef } from "react";

export function useSearchFunctionality() {
    const [searchTerm, setSearchTerm] = useState("");
    const searchMarkersRef = useRef<any[]>([]);

    return {
        searchTerm,
        setSearchTerm,
        searchMarkersRef
    };
}
