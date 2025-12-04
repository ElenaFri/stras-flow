import { useState } from "react";

export type ModalType = 
{
    modalVisible: boolean,
    setModalVisible: React.Dispatch<React.SetStateAction<boolean>>,
    modalListPointsVisible: boolean,
    setModalListPointsVisible: React.Dispatch<React.SetStateAction<boolean>>,
    connectionModalVisible: boolean,
    setConnectionModalVisible: React.Dispatch<React.SetStateAction<boolean>>,
    editModalVisible: boolean,
    setEditModalVisible: React.Dispatch<React.SetStateAction<boolean>>,
}

export function useModals(): ModalType
{
    const [modalVisible, setModalVisible] = useState(false);
    const [modalListPointsVisible, setModalListPointsVisible] = useState(false);
    const [connectionModalVisible, setConnectionModalVisible] = useState(false);
    const [editModalVisible, setEditModalVisible] = useState(false);


    return {
        modalVisible,
        setModalVisible,
        modalListPointsVisible,
        setModalListPointsVisible,
        connectionModalVisible,
        setConnectionModalVisible,
        editModalVisible,
        setEditModalVisible,
    };
};