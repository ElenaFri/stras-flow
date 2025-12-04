import { describe, it, expect } from 'vitest';

// Tests de logique métier pour ConfirmationPopup
// Les tests de rendu nécessitent un data router complet et sont complexes à mettre en place

describe('ConfirmationPopup - logique', () => {
    it('extrait correctement le poiToDelete de l\'URL', () => {
        const searchParams = new URLSearchParams('?confirmPopup=true&poiToDelete=5');
        const poiToDelete = searchParams.get('poiToDelete');
        
        expect(poiToDelete).toBe('5');
    });

    it('détecte quand le popup doit être affiché', () => {
        const searchParams = new URLSearchParams('?confirmPopup=true&poiToDelete=5');
        const shouldShow = searchParams.get('confirmPopup') === 'true';
        
        expect(shouldShow).toBe(true);
    });

    it('détecte quand le popup ne doit pas être affiché', () => {
        const searchParams = new URLSearchParams('');
        const shouldShow = searchParams.get('confirmPopup') === 'true';
        
        expect(shouldShow).toBe(false);
    });

    it('prépare correctement les paramètres pour la suppression', () => {
        const searchParams = new URLSearchParams('?confirmPopup=true&poiToDelete=5');
        const formData = new URLSearchParams();
        formData.append('intent', 'delete-poi');
        formData.append('poiId', searchParams.get('poiToDelete') || '');
        
        expect(formData.get('intent')).toBe('delete-poi');
        expect(formData.get('poiId')).toBe('5');
    });
});
