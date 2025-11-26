import { describe, it, expect } from 'vitest';
import { simpleMultiWordMatch } from "../../../../app/components/map/utils/searchHelpers";

describe('searchHelpers', () => {
  describe('simpleMultiWordMatch', () => {
    it('trouve une correspondance exacte', () => {
      const result = simpleMultiWordMatch('rue jean', ['Rue Jean Jaures']);
      expect(result.match).toBe(true);
      expect(result.score).toBeGreaterThan(0);
    });

    it('trouve une correspondance partielle', () => {
      const result = simpleMultiWordMatch('jean', ['Rue Jean Jaures']);
      expect(result.match).toBe(true);
      expect(result.score).toBeGreaterThan(0);
    });

    it('trouve une correspondance multi-mots', () => {
      const result = simpleMultiWordMatch('rue jean', ['Rue Jean Jaures']);
      expect(result.match).toBe(true);
      expect(result.score).toBeGreaterThan(0);
    });

    it('est insensible à la casse', () => {
      const result = simpleMultiWordMatch('RUE JEAN', ['rue jean jaures']);
      expect(result.match).toBe(true);
    });

    it('recherche exacte sur les accents', () => {
      const result = simpleMultiWordMatch('jaurès', ['Jaurès']);
      expect(result.match).toBe(true);
    });

    it('ne trouve pas de correspondance si aucun mot ne correspond', () => {
      const result = simpleMultiWordMatch('xyz', ['Rue Jean Jaures']);
      expect(result.match).toBe(false);
      expect(result.score).toBe(0);
    });

    it('trouve plusieurs mots peu importe l\'ordre', () => {
      const result1 = simpleMultiWordMatch('rue jean', ['Rue Jean Jaures']);
      const result2 = simpleMultiWordMatch('jean rue', ['Rue Jean Jaures']);
      
      expect(result1.match).toBe(true);
      expect(result2.match).toBe(true);
      expect(result1.score).toBeGreaterThan(0);
      expect(result2.score).toBeGreaterThan(0);
    });

    it('gère les chaînes vides', () => {
      const result = simpleMultiWordMatch('', ['Rue Jean']);
      expect(result.match).toBe(false);
      expect(result.score).toBe(0);
    });

    it('gère les tableaux vides', () => {
      const result = simpleMultiWordMatch('test', []);
      expect(result.match).toBe(false);
      expect(result.score).toBe(0);
    });

    it('cherche dans plusieurs champs', () => {
      const result = simpleMultiWordMatch('strasbourg', [
        'Pharmacie',
        'Rue Jean Jaures',
        'Strasbourg'
      ]);
      expect(result.match).toBe(true);
      expect(result.score).toBeGreaterThan(0);
    });
  });
});
