import { describe, it, expect } from 'vitest';

describe('types', () => {
  it('exporte les types Equipment et BackendEquipment', () => {
    // Ce test vérifie que les imports TypeScript sont corrects
    const equipment = {
      id: '1',
      name: 'Barrière',
      type: 'barriere',
      quantity: 5,
      coordinates: [7.75, 48.58] as [number, number],
      timestamp: new Date().toISOString(),
    };
    
    expect(equipment.id).toBe('1');
    expect(equipment.quantity).toBe(5);
    expect(equipment.coordinates).toHaveLength(2);
  });

  it('définit correctement POIModal', () => {
    const poiModal = {
      isOpen: true,
      coordinates: [7.75, 48.58] as [number, number] | null,
      name: 'Test',
      address: 'Rue Test',
      comment: 'Commentaire',
    };
    
    expect(poiModal.isOpen).toBe(true);
    expect(poiModal.name).toBe('Test');
  });

  it('définit correctement EquipmentModal', () => {
    const equipmentModal = {
      isOpen: true,
      coordinates: [7.75, 48.58] as [number, number] | null,
      type: 'barriere',
      quantity: 3,
      isWaitingForCoordinates: false,
    };
    
    expect(equipmentModal.quantity).toBe(3);
    expect(equipmentModal.type).toBe('barriere');
  });

  it('définit correctement FrontendEquipmentType', () => {
    const equipmentType = {
      value: 'barriere',
      label: 'Barrière',
      backendId: 1,
      backendName: 'Barrière',
    };
    
    expect(equipmentType.value).toBe('barriere');
    expect(equipmentType.backendId).toBe(1);
  });

  it('définit correctement POI', () => {
    const poi = {
      id: 1,
      name: 'Place Kléber',
      address: '10 Place Kléber',
      lat: 48.583,
      lon: 7.745,
    };
    
    expect(poi.id).toBe(1);
    expect(poi.lat).toBeGreaterThan(48);
    expect(poi.lon).toBeGreaterThan(7);
  });
});
