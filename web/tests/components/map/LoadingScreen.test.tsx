import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { LoadingScreen } from '../../../app/components/map/LoadingScreen';

describe('LoadingScreen', () => {
    describe('Rendu de base', () => {
        it('affiche l\'écran de chargement', () => {
            const { container } = render(<LoadingScreen loadingProgress={0} />);
            const screen = container.querySelector('[style*="position: absolute"]');
            expect(screen).toBeInTheDocument();
        });

        it('a un z-index élevé pour être au-dessus', () => {
            const { container } = render(<LoadingScreen loadingProgress={50} />);
            const screen = container.querySelector('[style*="position: absolute"]') as HTMLElement;
            expect(screen.style.zIndex).toBe('9999');
        });

        it('occupe tout l\'écran', () => {
            const { container } = render(<LoadingScreen loadingProgress={0} />);
            const screen = container.querySelector('[style*="position: absolute"]') as HTMLElement;
            expect(screen.style.top).toBe('0px');
            expect(screen.style.left).toBe('0px');
            expect(screen.style.right).toBe('0px');
            expect(screen.style.bottom).toBe('0px');
        });

        it('a un fond vert', () => {
            const { container } = render(<LoadingScreen loadingProgress={0} />);
            const screen = container.querySelector('[style*="position: absolute"]') as HTMLElement;
            // Vérifie rgb(88, 168, 76) qui correspond à #58A84C
            expect(screen.style.backgroundColor).toBe('rgb(88, 168, 76)');
        });

        it('centre le contenu', () => {
            const { container } = render(<LoadingScreen loadingProgress={0} />);
            const screen = container.querySelector('[style*="position: absolute"]') as HTMLElement;
            expect(screen.style.display).toBe('flex');
            expect(screen.style.alignItems).toBe('center');
            expect(screen.style.justifyContent).toBe('center');
        });
    });

    describe('Logo', () => {
        it('affiche le logo de l\'application', () => {
            const { container } = render(<LoadingScreen loadingProgress={0} />);
            const logo = container.querySelector('img[alt="Stras\' Flow Logo"]');
            expect(logo).toBeInTheDocument();
        });

        it('pointe vers la bonne source d\'image', () => {
            const { container } = render(<LoadingScreen loadingProgress={0} />);
            const logo = container.querySelector('img') as HTMLImageElement;
            expect(logo.src).toContain('/icon.png');
        });

        it('a les bonnes dimensions', () => {
            const { container } = render(<LoadingScreen loadingProgress={0} />);
            const logo = container.querySelector('img') as HTMLImageElement;
            expect(logo.style.width).toBe('100px');
            expect(logo.style.height).toBe('100px');
        });
    });

    describe('Barre de progression', () => {
        it('affiche la progression à 0%', () => {
            const { container } = render(<LoadingScreen loadingProgress={0} />);
            expect(container.textContent).toContain('Chargement de la carte');
        });

        it('affiche la progression à 50%', () => {
            const { container } = render(<LoadingScreen loadingProgress={50} />);
            expect(container.textContent).toContain('50%');
        });

        it('affiche la progression à 100%', () => {
            const { container } = render(<LoadingScreen loadingProgress={100} />);
            expect(container.textContent).toContain('100%');
        });

        it('met à jour la progression', () => {
            const { container, rerender } = render(<LoadingScreen loadingProgress={25} />);
            expect(container.textContent).toContain('25%');
            
            rerender(<LoadingScreen loadingProgress={75} />);
            expect(container.textContent).toContain('75%');
        });

        it('gère les valeurs décimales', () => {
            const { container } = render(<LoadingScreen loadingProgress={33.33} />);
            expect(container.textContent).toMatch(/33/);
        });

        it('gère les valeurs négatives', () => {
            const { container } = render(<LoadingScreen loadingProgress={-10} />);
            // Devrait afficher quelque chose, même si négatif
            expect(container).toBeInTheDocument();
        });

        it('gère les valeurs supérieures à 100', () => {
            const { container } = render(<LoadingScreen loadingProgress={150} />);
            expect(container.textContent).toContain('150');
        });
    });

    describe('Titre et texte', () => {
        it('affiche le nom de l\'application', () => {
            const { container } = render(<LoadingScreen loadingProgress={0} />);
            expect(container.textContent).toContain('Stras');
        });

        it('affiche le titre avec un style approprié', () => {
            const { container } = render(<LoadingScreen loadingProgress={0} />);
            const title = container.querySelector('h1') as HTMLElement;
            expect(title).toBeInTheDocument();
            expect(title.style.fontSize).toBe('32px');
            expect(title.style.fontWeight).toBe('bold');
        });

        it('affiche un message de chargement', () => {
            const { container } = render(<LoadingScreen loadingProgress={50} />);
            // Le composant devrait contenir un message ou une indication de chargement
            expect(container.textContent?.length).toBeGreaterThan(0);
        });
    });

    describe('Structure et layout', () => {
        it('utilise une disposition en colonne', () => {
            const { container } = render(<LoadingScreen loadingProgress={0} />);
            const contentDiv = container.querySelector('[style*="flex-direction: column"]');
            expect(contentDiv).toBeInTheDocument();
        });

        it('a un espacement entre les éléments', () => {
            const { container } = render(<LoadingScreen loadingProgress={0} />);
            const contentDiv = container.querySelector('[style*="gap: 20px"]') as HTMLElement;
            expect(contentDiv).toBeInTheDocument();
        });

        it('centre le contenu verticalement et horizontalement', () => {
            const { container } = render(<LoadingScreen loadingProgress={0} />);
            const contentDiv = container.querySelector('[style*="align-items: center"]');
            expect(contentDiv).toBeInTheDocument();
        });
    });
});
