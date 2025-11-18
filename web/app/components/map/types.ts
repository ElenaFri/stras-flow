export interface Equipment {
    id: string;
    name: string;
    type: string;
    quantity: number;
    coordinates: [number, number];
    timestamp: string;
}

export interface BackendEquipment {
    id: number;
    typeId: number;
    quantity: number;
    lat: number;
    lon: number;
    createdAt: string;
    type?: {
        id: number;
        name: string;
        description?: string;
    };
}

export interface EquipmentModal {
    isOpen: boolean;
    coordinates: [number, number] | null;
    name: string;
    address: string;
    type: string;
    quantity: number;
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
