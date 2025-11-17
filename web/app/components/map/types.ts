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
    type: string;
    quantity: number;
}

export interface EquipmentType {
    value: string;
    label: string;
    backendName: string;
}
