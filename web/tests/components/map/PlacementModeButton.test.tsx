import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PlacementModeButton } from '../../../app/components/map/PlacementModeButton';
import { BrowserRouter } from 'react-router';

describe('PlacementModeButton', () => {
    it('affiche le bouton de mode placement', () => {
        render(
            <BrowserRouter>
                <PlacementModeButton />
            </BrowserRouter>
        );
        
        expect(screen.getByTitle(/Activer le mode placement/i)).toBeInTheDocument();
    });

    it('affiche l\'icône de plus par défaut', () => {
        render(
            <BrowserRouter>
                <PlacementModeButton />
            </BrowserRouter>
        );
        
        const button = screen.getByTitle(/Activer le mode placement/i);
        expect(button.textContent).toBe('➕');
    });

    it('affiche toujours le même icône mais change le titre et la rotation', () => {
        window.history.pushState({}, '', '/map?mode=placement');
        
        render(
            <BrowserRouter>
                <PlacementModeButton />
            </BrowserRouter>
        );
        
        expect(screen.getByTitle(/Désactiver le mode placement/i)).toBeInTheDocument();
        const button = screen.getByTitle(/Désactiver le mode placement/i);
        expect(button.textContent).toBe('➕');
    });

    it('est positionné en haut à droite', () => {
        const { container } = render(
            <BrowserRouter>
                <PlacementModeButton />
            </BrowserRouter>
        );
        
        const link = container.querySelector('a');
        const style = window.getComputedStyle(link!.parentElement!);
        
        expect(style.position).toBe('absolute');
    });
});
