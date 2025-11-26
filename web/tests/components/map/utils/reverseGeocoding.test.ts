import { describe, it, expect } from 'vitest';
import { findNearestAddress } from "../../../../app/components/map/utils/reverseGeocoding";

describe('reverseGeocoding', () => {
  describe('findNearestAddress', () => {
    const mockFeatures = [
      {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [7.75, 48.58],
        },
        properties: {
          tags: {
            'addr:street': 'Rue de la Paix',
            'addr:housenumber': '10',
            'addr:city': 'Strasbourg',
          },
        },
      },
      {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [7.76, 48.59],
        },
        properties: {
          tags: {
            'addr:street': 'Avenue des Vosges',
            'addr:housenumber': '25',
          },
        },
      },
    ];

    it('trouve l\'adresse la plus proche', () => {
      const address = findNearestAddress(48.58, 7.75, mockFeatures as any);
      expect(address).toContain('Rue de la Paix');
      expect(address).toContain('10');
    });

    it('retourne null si aucune feature n\'a d\'adresse', () => {
      const noAddressFeatures = [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [7.75, 48.58] },
          properties: { tags: {} },
        },
      ];
      const address = findNearestAddress(48.58, 7.75, noAddressFeatures as any);
      expect(address).toBeNull();
    });

    it('retourne null si le tableau est vide', () => {
      const address = findNearestAddress(48.58, 7.75, []);
      expect(address).toBeNull();
    });

    it('gère les features sans tags', () => {
      const noTagsFeatures = [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [7.75, 48.58] },
          properties: {},
        },
      ];
      const address = findNearestAddress(48.58, 7.75, noTagsFeatures as any);
      expect(address).toBeNull();
    });

    it('construit l\'adresse complète correctement', () => {
      const address = findNearestAddress(48.58, 7.75, mockFeatures as any);
      expect(address).toContain('Rue de la Paix');
      expect(address).toContain('10');
    });

    it('retourne null sans numéro de rue', () => {
      const noNumberFeatures = [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [7.75, 48.58] },
          properties: {
            tags: {
              'addr:street': 'Place Kléber',
              'addr:city': 'Strasbourg',
            },
          },
        },
      ];
      const address = findNearestAddress(48.58, 7.75, noNumberFeatures as any);
      expect(address).toBeNull();
    });

    it('sélectionne la feature la plus proche parmi plusieurs', () => {
      // Le premier point est à (7.75, 48.58)
      // Le second à (7.76, 48.59) - plus éloigné
      // Recherche à (7.750001, 48.580001) - très proche du premier
      const address = findNearestAddress(48.580001, 7.750001, mockFeatures as any);
      expect(address).toContain('Rue de la Paix');
    });
  });
});
