export interface Equipment {
    id: string;
    name: string;
    type: string;
    quantity: number;
    coordinates: [number, number];
    timestamp: string;
    poiId?: number;
}

export interface BackendEquipment {
    id: number;
    typeId: number;
    quantity: number;
    lat: number;
    lon: number;
    createdAt: string;
    poiId?: number;
    type?: {
        id: number;
        name: string;
        description?: string;
    };
}

export interface POIModal {
    isOpen: boolean;
    coordinates: [number, number] | null;
    name: string;
    address: string;
    zipCode?: string;
    city?: string;
    comment?: string;
    poiId?: number;
}

export interface EquipmentModal {
    isOpen: boolean;
    coordinates: [number, number] | null;
    type: string;
    quantity: number;
    isWaitingForCoordinates?: boolean;
    poiScreenPosition?: { x: number; y: number };
}

export interface POI {
    id: number;
    name: string;
    address?: string;
    lat: number;
    lon: number;
}

export interface EquipmentType {
    id: number;
    name: string;
    description?: string;
    sizes?: string[];
}

export interface FrontendEquipmentType {
    value: string;
    label: string;
    backendId: number;
    backendName: string;
}
