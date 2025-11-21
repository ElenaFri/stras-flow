import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { EquipmentModal } from './EquipmentModal';

describe('EquipmentModal', () => {
  const defaultModal = {
    isOpen: false,
    coordinates: null,
    type: '',
    quantity: 1,
    isWaitingForCoordinates: false,
  };

  const equipmentTypes = [
    { value: 'barriere', label: 'Barrière', backendId: 1, backendName: 'Barrière' },
    { value: 'panneau', label: 'Panneau', backendId: 2, backendName: 'Panneau' },
  ];

  it('n\'affiche rien quand isOpen est false', () => {
    const { container } = render(
      <EquipmentModal
        modal={defaultModal}
        equipmentTypes={equipmentTypes}
        poiName=""
        onUpdate={() => {}}
        onSubmit={() => {}}
        onCancel={() => {}}
        onRequestCoordinates={() => {}}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it('affiche le modal quand isOpen est true', () => {
    render(
      <EquipmentModal
        modal={{ ...defaultModal, isOpen: true }}
        equipmentTypes={equipmentTypes}
        poiName="Test POI"
        onUpdate={() => {}}
        onSubmit={() => {}}
        onCancel={() => {}}
        onRequestCoordinates={() => {}}
      />
    );

    expect(screen.getByText(/Ajouter un équipement/i)).toBeInTheDocument();
  });

  it('affiche le nom du POI', () => {
    render(
      <EquipmentModal
        modal={{ ...defaultModal, isOpen: true }}
        equipmentTypes={equipmentTypes}
        poiName="Pharmacie Centrale"
        onUpdate={() => {}}
        onSubmit={() => {}}
        onCancel={() => {}}
        onRequestCoordinates={() => {}}
      />
    );

    expect(screen.getByText(/Pharmacie Centrale/i)).toBeInTheDocument();
  });

  it('affiche les types d\'équipement disponibles', () => {
    render(
      <EquipmentModal
        modal={{ ...defaultModal, isOpen: true, type: 'barriere' }}
        equipmentTypes={equipmentTypes}
        poiName=""
        onUpdate={() => {}}
        onSubmit={() => {}}
        onCancel={() => {}}
        onRequestCoordinates={() => {}}
      />
    );

    expect(screen.getByText('Barrière')).toBeInTheDocument();
  });

  it('permet de changer la quantité', () => {
    const handleUpdate = vi.fn();
    render(
      <EquipmentModal
        modal={{ ...defaultModal, isOpen: true, type: 'barriere' }}
        equipmentTypes={equipmentTypes}
        poiName=""
        onUpdate={handleUpdate}
        onSubmit={() => {}}
        onCancel={() => {}}
        onRequestCoordinates={() => {}}
      />
    );

    const input = screen.getByDisplayValue('1');
    fireEvent.change(input, { target: { value: '5' } });

    expect(handleUpdate).toHaveBeenCalled();
  });

  it('appelle onCancel quand on annule', () => {
    const handleCancel = vi.fn();
    render(
      <EquipmentModal
        modal={{ ...defaultModal, isOpen: true }}
        equipmentTypes={equipmentTypes}
        poiName=""
        onUpdate={() => {}}
        onSubmit={() => {}}
        onCancel={handleCancel}
        onRequestCoordinates={() => {}}
      />
    );

    const button = screen.getByText(/Annuler/i);
    fireEvent.click(button);

    expect(handleCancel).toHaveBeenCalled();
  });

  it('désactive le bouton d\'ajout si pas de coordonnées', () => {
    render(
      <EquipmentModal
        modal={{ ...defaultModal, isOpen: true, type: 'barriere' }}
        equipmentTypes={equipmentTypes}
        poiName=""
        onUpdate={() => {}}
        onSubmit={() => {}}
        onCancel={() => {}}
        onRequestCoordinates={() => {}}
      />
    );

    const button = screen.getByText(/Ajouter l'équipement/i);
    expect(button).toBeDisabled();
  });

  it('active le bouton d\'ajout avec coordonnées et type', () => {
    render(
      <EquipmentModal
        modal={{ 
          ...defaultModal, 
          isOpen: true, 
          type: 'barriere',
          coordinates: [7.75, 48.58]
        }}
        equipmentTypes={equipmentTypes}
        poiName=""
        onUpdate={() => {}}
        onSubmit={() => {}}
        onCancel={() => {}}
        onRequestCoordinates={() => {}}
      />
    );

    const button = screen.getByText(/Ajouter l'équipement/i);
    expect(button).not.toBeDisabled();
  });
});
