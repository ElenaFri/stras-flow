import { Filter } from "lucide-react";
import type { EquipmentType } from "./types";

interface EquipmentTypeFilterProps {
    equipmentTypes: EquipmentType[];
    selectedTypeIds: number[];
    onSelectionChange: (typeIds: number[]) => void;
}

export function EquipmentTypeFilter({ 
    equipmentTypes, 
    selectedTypeIds, 
    onSelectionChange 
}: EquipmentTypeFilterProps) {
    const handleToggleType = (typeId: number) => {
        if (selectedTypeIds.includes(typeId)) {
            // Retirer le type
            onSelectionChange(selectedTypeIds.filter(id => id !== typeId));
        } else {
            // Ajouter le type
            onSelectionChange([...selectedTypeIds, typeId]);
        }
    };

    const handleSelectAll = () => {
        onSelectionChange(equipmentTypes.map(t => t.id));
    };

    const handleDeselectAll = () => {
        onSelectionChange([]);
    };

    const allSelected = selectedTypeIds.length === equipmentTypes.length;
    const noneSelected = selectedTypeIds.length === 0;

    return (
        <div style={{
            position: 'absolute',
            top: '80px',
            right: '20px',
            backgroundColor: 'white',
            borderRadius: '12px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            minWidth: '260px',
            maxWidth: '280px',
            maxHeight: '500px',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 900,
            overflow: 'hidden'
        }}>
            {/* Header rose */}
            <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 14px',
                backgroundColor: '#C997EA'
            }}>
                <Filter size={18} color="#000" />
                <h3 style={{
                    margin: 0,
                    fontSize: '15px',
                    fontWeight: '600',
                    color: '#000',
                    flex: 1
                }}>
                    Filtrer les équipements
                </h3>
            </div>

            {/* Boutons Tout/Aucun */}
            <div style={{
                display: 'flex',
                gap: '8px',
                margin: '12px 14px 10px 14px'
            }}>
                <button
                    onClick={handleSelectAll}
                    disabled={allSelected}
                    style={{
                        flex: 1,
                        padding: '6px 10px',
                        fontSize: '12px',
                        fontWeight: '600',
                        color: allSelected ? '#999' : '#58A84C',
                        backgroundColor: allSelected ? '#f5f5f5' : 'white',
                        border: `1px solid ${allSelected ? '#ddd' : '#58A84C'}`,
                        borderRadius: '8px',
                        cursor: allSelected ? 'not-allowed' : 'pointer'
                    }}
                >
                    Tout
                </button>
                <button
                    onClick={handleDeselectAll}
                    disabled={noneSelected}
                    style={{
                        flex: 1,
                        padding: '6px 10px',
                        fontSize: '12px',
                        fontWeight: '600',
                        color: noneSelected ? '#999' : '#E74C3C',
                        backgroundColor: noneSelected ? '#f5f5f5' : 'white',
                        border: `1px solid ${noneSelected ? '#ddd' : '#E74C3C'}`,
                        borderRadius: '8px',
                        cursor: noneSelected ? 'not-allowed' : 'pointer'
                    }}
                >
                    Aucun
                </button>
            </div>

            {/* Liste des types */}
            <div style={{
                overflowY: 'auto',
                flex: 1,
                padding: '0 14px'
            }}>
                {equipmentTypes.map(type => {
                    const isSelected = selectedTypeIds.includes(type.id);
                    return (
                        <label
                            key={type.id}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                padding: '7px 8px',
                                marginBottom: '3px',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                backgroundColor: isSelected ? '#F0E6F6' : 'transparent',
                                transition: 'background-color 0.2s'
                            }}
                            onMouseEnter={(e) => {
                                if (!isSelected) {
                                    e.currentTarget.style.backgroundColor = '#F9F9F9';
                                }
                            }}
                            onMouseLeave={(e) => {
                                if (!isSelected) {
                                    e.currentTarget.style.backgroundColor = 'transparent';
                                }
                            }}
                        >
                            <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleToggleType(type.id)}
                                style={{
                                    marginRight: '8px',
                                    width: '16px',
                                    height: '16px',
                                    cursor: 'pointer',
                                    accentColor: '#8A33A6'
                                }}
                            />
                            <span style={{
                                fontSize: '13px',
                                color: '#000',
                                fontWeight: isSelected ? '600' : '400'
                            }}>
                                {type.name}
                            </span>
                        </label>
                    );
                })}
            </div>

            {/* Footer avec compteur */}
            <div style={{
                margin: '10px 14px 12px 14px',
                paddingTop: '10px',
                borderTop: '1px solid #E0E0E0',
                fontSize: '12px',
                color: '#666',
                textAlign: 'center'
            }}>
                {selectedTypeIds.length} / {equipmentTypes.length} type{equipmentTypes.length > 1 ? 's' : ''} sélectionné{selectedTypeIds.length > 1 ? 's' : ''}
            </div>
        </div>
    );
}
