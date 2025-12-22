import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { EquipmentTypeFilter } from '~/components/map/EquipmentTypeFilter';

// Mock lucide-react
vi.mock('lucide-react', () => ({
    Filter: ({ size, color }: any) => <svg data-testid="filter-icon" width={size} height={size} fill={color} />
}));

describe('EquipmentTypeFilter', () => {
    const mockEquipmentTypes = [
        { id: 1, name: 'Cône' },
        { id: 2, name: 'Barrière' },
        { id: 3, name: 'Panneau' },
        { id: 4, name: 'Ruban de balisage' }
    ];

    const mockOnSelectionChange = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('Rendu et affichage', () => {
        it('affiche le titre du filtre', () => {
            render(
                <EquipmentTypeFilter 
                    equipmentTypes={mockEquipmentTypes}
                    selectedTypeIds={[]}
                    onSelectionChange={mockOnSelectionChange}
                />
            );
            expect(screen.getByText('Filtrer les équipements')).toBeInTheDocument();
        });

        it('affiche l\'icône de filtre', () => {
            render(
                <EquipmentTypeFilter 
                    equipmentTypes={mockEquipmentTypes}
                    selectedTypeIds={[]}
                    onSelectionChange={mockOnSelectionChange}
                />
            );
            expect(screen.getByTestId('filter-icon')).toBeInTheDocument();
        });

        it('affiche tous les types d\'équipement', () => {
            render(
                <EquipmentTypeFilter 
                    equipmentTypes={mockEquipmentTypes}
                    selectedTypeIds={[]}
                    onSelectionChange={mockOnSelectionChange}
                />
            );
            
            expect(screen.getByText('Cône')).toBeInTheDocument();
            expect(screen.getByText('Barrière')).toBeInTheDocument();
            expect(screen.getByText('Panneau')).toBeInTheDocument();
            expect(screen.getByText('Ruban de balisage')).toBeInTheDocument();
        });

        it('affiche les boutons Tout et Aucun', () => {
            render(
                <EquipmentTypeFilter 
                    equipmentTypes={mockEquipmentTypes}
                    selectedTypeIds={[]}
                    onSelectionChange={mockOnSelectionChange}
                />
            );
            
            expect(screen.getByText('Tout')).toBeInTheDocument();
            expect(screen.getByText('Aucun')).toBeInTheDocument();
        });
    });

    describe('Compteur de sélection', () => {
        it('affiche 0 / 4 types sélectionnés quand aucune sélection', () => {
            const { container } = render(
                <EquipmentTypeFilter 
                    equipmentTypes={mockEquipmentTypes}
                    selectedTypeIds={[]}
                    onSelectionChange={mockOnSelectionChange}
                />
            );
            // Le composant affiche "sélectionné" au singulier pour 0
            expect(container.textContent).toContain('0 / 4 type');
        });

        it('affiche 2 / 4 types sélectionnés quand 2 sélectionnés', () => {
            const { container } = render(
                <EquipmentTypeFilter 
                    equipmentTypes={mockEquipmentTypes}
                    selectedTypeIds={[1, 2]}
                    onSelectionChange={mockOnSelectionChange}
                />
            );
            expect(container.textContent).toContain('2 / 4 types sélectionnés');
        });

        it('affiche 4 / 4 types sélectionnés quand tous sélectionnés', () => {
            const { container } = render(
                <EquipmentTypeFilter 
                    equipmentTypes={mockEquipmentTypes}
                    selectedTypeIds={[1, 2, 3, 4]}
                    onSelectionChange={mockOnSelectionChange}
                />
            );
            expect(container.textContent).toContain('4 / 4 types sélectionnés');
        });

        it('affiche le singulier pour 1 type', () => {
            const { container } = render(
                <EquipmentTypeFilter 
                    equipmentTypes={[{ id: 1, name: 'Cône' }]}
                    selectedTypeIds={[1]}
                    onSelectionChange={mockOnSelectionChange}
                />
            );
            expect(container.textContent).toContain('1 / 1 type sélectionné');
        });
    });

    describe('Sélection des types', () => {
        it('coche les types sélectionnés', () => {
            const { container } = render(
                <EquipmentTypeFilter 
                    equipmentTypes={mockEquipmentTypes}
                    selectedTypeIds={[1, 3]}
                    onSelectionChange={mockOnSelectionChange}
                />
            );
            
            const checkboxes = container.querySelectorAll('input[type="checkbox"]');
            expect((checkboxes[0] as HTMLInputElement).checked).toBe(true);
            expect((checkboxes[1] as HTMLInputElement).checked).toBe(false);
            expect((checkboxes[2] as HTMLInputElement).checked).toBe(true);
            expect((checkboxes[3] as HTMLInputElement).checked).toBe(false);
        });

        it('ajoute un type quand on clique dessus', () => {
            const { container } = render(
                <EquipmentTypeFilter 
                    equipmentTypes={mockEquipmentTypes}
                    selectedTypeIds={[1]}
                    onSelectionChange={mockOnSelectionChange}
                />
            );
            
            const checkboxes = container.querySelectorAll('input[type="checkbox"]');
            fireEvent.click(checkboxes[1]); // Barrière
            
            expect(mockOnSelectionChange).toHaveBeenCalledWith([1, 2]);
        });

        it('retire un type quand on clique dessus et qu\'il est déjà sélectionné', () => {
            const { container } = render(
                <EquipmentTypeFilter 
                    equipmentTypes={mockEquipmentTypes}
                    selectedTypeIds={[1, 2, 3]}
                    onSelectionChange={mockOnSelectionChange}
                />
            );
            
            const checkboxes = container.querySelectorAll('input[type="checkbox"]');
            fireEvent.click(checkboxes[1]); // Barrière
            
            expect(mockOnSelectionChange).toHaveBeenCalledWith([1, 3]);
        });
    });

    describe('Boutons Tout/Aucun', () => {
        it('sélectionne tous les types quand on clique sur Tout', () => {
            render(
                <EquipmentTypeFilter 
                    equipmentTypes={mockEquipmentTypes}
                    selectedTypeIds={[1]}
                    onSelectionChange={mockOnSelectionChange}
                />
            );
            
            const toutButton = screen.getByText('Tout');
            fireEvent.click(toutButton);
            
            expect(mockOnSelectionChange).toHaveBeenCalledWith([1, 2, 3, 4]);
        });

        it('désélectionne tous les types quand on clique sur Aucun', () => {
            render(
                <EquipmentTypeFilter 
                    equipmentTypes={mockEquipmentTypes}
                    selectedTypeIds={[1, 2, 3]}
                    onSelectionChange={mockOnSelectionChange}
                />
            );
            
            const aucunButton = screen.getByText('Aucun');
            fireEvent.click(aucunButton);
            
            expect(mockOnSelectionChange).toHaveBeenCalledWith([]);
        });

        it('désactive le bouton Tout quand tous les types sont sélectionnés', () => {
            render(
                <EquipmentTypeFilter 
                    equipmentTypes={mockEquipmentTypes}
                    selectedTypeIds={[1, 2, 3, 4]}
                    onSelectionChange={mockOnSelectionChange}
                />
            );
            
            const toutButton = screen.getByText('Tout') as HTMLButtonElement;
            expect(toutButton.disabled).toBe(true);
        });

        it('désactive le bouton Aucun quand aucun type n\'est sélectionné', () => {
            render(
                <EquipmentTypeFilter 
                    equipmentTypes={mockEquipmentTypes}
                    selectedTypeIds={[]}
                    onSelectionChange={mockOnSelectionChange}
                />
            );
            
            const aucunButton = screen.getByText('Aucun') as HTMLButtonElement;
            expect(aucunButton.disabled).toBe(true);
        });
    });

    describe('Cas limites', () => {
        it('gère une liste vide de types d\'équipement', () => {
            const { container } = render(
                <EquipmentTypeFilter 
                    equipmentTypes={[]}
                    selectedTypeIds={[]}
                    onSelectionChange={mockOnSelectionChange}
                />
            );
            
            // Le composant affiche "sélectionné" au singulier pour 0
            expect(container.textContent).toContain('0 / 0 type');
        });

        it('gère un seul type d\'équipement', () => {
            const { container } = render(
                <EquipmentTypeFilter 
                    equipmentTypes={[{ id: 1, name: 'Cône' }]}
                    selectedTypeIds={[]}
                    onSelectionChange={mockOnSelectionChange}
                />
            );
            
            expect(screen.getByText('Cône')).toBeInTheDocument();
            expect(container.textContent).toContain('0 / 1 type sélectionné');
        });
    });

    describe('Style et interaction', () => {
        it('applique un style différent aux types sélectionnés', () => {
            const { container } = render(
                <EquipmentTypeFilter 
                    equipmentTypes={mockEquipmentTypes}
                    selectedTypeIds={[1]}
                    onSelectionChange={mockOnSelectionChange}
                />
            );
            
            const labels = container.querySelectorAll('label');
            expect(labels[0].style.backgroundColor).toBe('rgb(240, 230, 246)');
            expect(labels[1].style.backgroundColor).toBe('transparent');
        });
    });
});
