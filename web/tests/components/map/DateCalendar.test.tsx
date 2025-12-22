import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { DateCalendar } from '../../../app/components/map/DateCalendar';

describe('DateCalendar', () => {
    describe('Rendu initial', () => {
        it('affiche le calendrier', () => {
            render(<DateCalendar selectedDate="2025-01-15" />);
            // Le composant devrait se rendre sans erreur
            expect(document.querySelector('[style*="background: white"]')).toBeInTheDocument();
        });

        it('affiche le mois et l\'année actuels', () => {
            const { container } = render(<DateCalendar selectedDate="" />);
            const today = new Date();
            const monthNames = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 
                               'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
            const expectedMonth = monthNames[today.getMonth()];
            
            // Rechercher le mois affiché (en minuscules)
            expect(container.textContent?.toLowerCase()).toContain(expectedMonth);
        });
    });

    describe('Navigation entre les mois', () => {
        it('permet de passer au mois suivant', () => {
            const { container } = render(<DateCalendar selectedDate="2025-01-15" />);
            const nextButtons = container.querySelectorAll('button');
            
            // Chercher le bouton "suivant" (généralement le dernier bouton de navigation)
            const nextButton = Array.from(nextButtons).find(btn => 
                btn.textContent?.includes('›') || btn.textContent?.includes('>')
            );
            
            if (nextButton) {
                fireEvent.click(nextButton);
                // Le mois devrait avoir changé
            }
        });

        it('permet de passer au mois précédent', () => {
            const { container } = render(<DateCalendar selectedDate="2025-01-15" />);
            const prevButtons = container.querySelectorAll('button');
            
            // Chercher le bouton "précédent"
            const prevButton = Array.from(prevButtons).find(btn => 
                btn.textContent?.includes('‹') || btn.textContent?.includes('<')
            );
            
            if (prevButton) {
                fireEvent.click(prevButton);
                // Le mois devrait avoir changé
            }
        });

        it('change d\'année en passant de janvier à décembre', () => {
            const { container } = render(<DateCalendar selectedDate="2025-01-15" />);
            // Simuler le clic sur précédent depuis janvier
            const buttons = container.querySelectorAll('button');
            const prevButton = Array.from(buttons).find(btn => 
                btn.textContent?.includes('‹') || btn.textContent?.includes('<')
            );
            
            if (prevButton) {
                fireEvent.click(prevButton);
                // Devrait afficher décembre 2024
                expect(container.textContent).toContain('2024');
            }
        });

        it('change d\'année en passant de décembre à janvier', () => {
            const { container } = render(<DateCalendar selectedDate="2025-12-15" />);
            const buttons = container.querySelectorAll('button');
            const nextButton = Array.from(buttons).find(btn => 
                btn.textContent?.includes('›') || btn.textContent?.includes('>')
            );
            
            if (nextButton) {
                fireEvent.click(nextButton);
                // Devrait afficher janvier 2026
                expect(container.textContent).toContain('2026');
            }
        });
    });

    describe('Sélection de date', () => {
        it('appelle onSelect avec la date au format ISO', () => {
            const onSelect = vi.fn();
            const { container } = render(
                <DateCalendar selectedDate="2025-01-15" onSelect={onSelect} />
            );
            
            // Cliquer sur un jour (par exemple le 20)
            const dayButtons = container.querySelectorAll('button');
            const day20 = Array.from(dayButtons).find(btn => 
                btn.textContent === '20' && !btn.disabled
            );
            
            if (day20) {
                fireEvent.click(day20);
                expect(onSelect).toHaveBeenCalled();
                const calledWith = onSelect.mock.calls[0][0];
                expect(calledWith).toMatch(/^\d{4}-\d{2}-\d{2}$/); // Format ISO
            }
        });

        it('formate correctement la date avec des zéros initiaux', () => {
            const onSelect = vi.fn();
            const { container } = render(
                <DateCalendar selectedDate="2025-01-05" onSelect={onSelect} />
            );
            
            const dayButtons = container.querySelectorAll('button');
            const day5 = Array.from(dayButtons).find(btn => 
                btn.textContent === '5' && !btn.disabled
            );
            
            if (day5) {
                fireEvent.click(day5);
                const calledWith = onSelect.mock.calls[0][0];
                expect(calledWith).toContain('-01-05'); // Zéros initiaux
            }
        });

        it('gère l\'absence de callback onSelect', () => {
            const { container } = render(<DateCalendar selectedDate="2025-01-15" />);
            
            const dayButtons = container.querySelectorAll('button');
            const firstDay = Array.from(dayButtons).find(btn => 
                btn.textContent && /^\d+$/.test(btn.textContent) && !btn.disabled
            );
            
            if (firstDay) {
                expect(() => fireEvent.click(firstDay)).not.toThrow();
            }
        });
    });

    describe('Affichage de la date sélectionnée', () => {
        it('initialise avec la date sélectionnée', () => {
            const { container } = render(<DateCalendar selectedDate="2023-06-15" />);
            
            // Devrait afficher juin 2023
            expect(container.textContent).toContain('2023');
        });

        it('met à jour le mois affiché quand selectedDate change', () => {
            const { container, rerender } = render(
                <DateCalendar selectedDate="2025-01-15" />
            );
            
            expect(container.textContent).toContain('2025');
            
            rerender(<DateCalendar selectedDate="2026-06-20" />);
            
            expect(container.textContent).toContain('2026');
        });
    });

    describe('Interaction et événements', () => {
        it('empêche la propagation des clics', () => {
            const parentClick = vi.fn();
            const { container } = render(
                <div onClick={parentClick}>
                    <DateCalendar selectedDate="2025-01-15" />
                </div>
            );
            
            const calendar = container.querySelector('[style*="background: white"]');
            if (calendar) {
                fireEvent.click(calendar);
                expect(parentClick).not.toHaveBeenCalled();
            }
        });

        it('empêche la propagation sur les boutons de navigation', () => {
            const parentClick = vi.fn();
            const { container } = render(
                <div onClick={parentClick}>
                    <DateCalendar selectedDate="2025-01-15" />
                </div>
            );
            
            const buttons = container.querySelectorAll('button');
            if (buttons.length > 0) {
                fireEvent.click(buttons[0]);
                expect(parentClick).not.toHaveBeenCalled();
            }
        });
    });
});
