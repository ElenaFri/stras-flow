import { useState, useRef } from "react";
import type { BackendEquipment, EquipmentModal, FrontendEquipmentType } from "../types";

export function useEquipmentManagement() {
    const [, setEquipments] = useState<BackendEquipment[]>([]);
    const [equipmentTypes, setEquipmentTypes] = useState<FrontendEquipmentType[]>([]);
    const [equipmentModal, setEquipmentModal] = useState<EquipmentModal>({
        isOpen: false,
        coordinates: null,
        type: "",
        quantity: 1,
        isWaitingForCoordinates: false
    });
    const [showConfirmationPopup, setShowConfirmationPopup] = useState(false);
    const equipmentModalRef = useRef<EquipmentModal>(equipmentModal);
    const equipmentMarkersRef = useRef<any[]>([]);

    return {
        setEquipments,
        equipmentTypes,
        setEquipmentTypes,
        equipmentModal,
        setEquipmentModal,
        showConfirmationPopup,
        setShowConfirmationPopup,
        equipmentModalRef,
        equipmentMarkersRef
    };
}
