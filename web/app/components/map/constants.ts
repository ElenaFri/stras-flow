import type { EquipmentType } from "./types";

export const API_BASE_URL = "http://localhost:4000/api";

export const EQUIPMENT_TYPES: EquipmentType[] = [
    { value: "gba", label: "Glissière béton armé (GBA)", backendName: "Glissières béton armé" },
    { value: "bloc_beton", label: "Bloc de béton", backendName: "Blocs de béton" },
    { value: "barriere_heras", label: "Barrière Héras", backendName: "Barrières Héras" },
    { value: "obstacle", label: "Obstacle", backendName: "Obstacles" },
    { value: "engin_blocage", label: "Engin de blocage", backendName: "Engins de blocage" }
];
