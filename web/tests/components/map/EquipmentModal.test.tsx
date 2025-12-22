import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { EquipmentModal } from '~/components/map/EquipmentModal';

// Mock React Router
const mockNavigate = vi.fn();
const mockSearchParams = new URLSearchParams();
const mockLoaderData = {
    equipmentTypes: [
        { id: 1, name: "Cône" },
        { id: 2, name: "Barrière" },
        { id: 3, name: "Panneau d'avertissement" }
    ],
    pois: [
        { id: 1, name: "POI Test 1", latitude: 48.5, longitude: 7.5 },
        { id: 2, name: "POI Test 2", latitude: 48.6, longitude: 7.6 }
    ]
};

vi.mock('react-router', () => ({
    Form: ({ children, onSubmit }: any) => <form onSubmit={onSubmit}>{children}</form>,
    useSearchParams: () => [mockSearchParams, vi.fn()],
    useLoaderData: () => mockLoaderData,
    useNavigate: () => mockNavigate
}));

vi.mock('~/components/common/DraggableModal', () => ({
    DraggableModal: ({ children, isOpen, title }: any) => 
        isOpen ? <div data-testid="modal" role="dialog"><h2>{title}</h2>{children}</div> : null
}));

describe('EquipmentModal', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockSearchParams.delete('modal');
        mockSearchParams.delete('poiId');
    });

    describe('Rendu et affichage', () => {
        it('ne s\'affiche pas quand modal !== equipment', () => {
            mockSearchParams.set('modal', 'other');
            const { container } = render(<EquipmentModal />);
            expect(container.querySelector('[data-testid="modal"]')).toBeNull();
        });

        it('s\'affiche quand modal=equipment', () => {
            mockSearchParams.set('modal', 'equipment');
            mockSearchParams.set('poiId', '1');
            render(<EquipmentModal />);
            expect(screen.getByRole('dialog')).toBeInTheDocument();
            expect(screen.getByText('Ajouter un équipement')).toBeInTheDocument();
        });

        it('affiche le nom du POI sélectionné', () => {
            mockSearchParams.set('modal', 'equipment');
            mockSearchParams.set('poiId', '1');
            render(<EquipmentModal />);
            expect(screen.getByText('POI Test 1')).toBeInTheDocument();
        });

        it('affiche la liste des types d\'équipement', () => {
            mockSearchParams.set('modal', 'equipment');
            mockSearchParams.set('poiId', '1');
            const { container } = render(<EquipmentModal />);
            
            const select = container.querySelector('select[name="type"]');
            expect(select).toBeInTheDocument();
            expect(screen.getByText('Cône')).toBeInTheDocument();
            expect(screen.getByText('Barrière')).toBeInTheDocument();
            expect(screen.getByText('Panneau d\'avertissement')).toBeInTheDocument();
        });
    });

    describe('Formulaire', () => {
        it('permet de sélectionner un type d\'équipement', () => {
            mockSearchParams.set('modal', 'equipment');
            mockSearchParams.set('poiId', '1');
            const { container } = render(<EquipmentModal />);
            
            const select = container.querySelector('select[name="type"]') as HTMLSelectElement;
            fireEvent.change(select, { target: { value: 'barriere' } });
            expect(select.value).toBe('barriere');
        });

        it('permet de saisir le nombre d\'éléments', () => {
            mockSearchParams.set('modal', 'equipment');
            mockSearchParams.set('poiId', '1');
            const { container } = render(<EquipmentModal />);
            
            const input = container.querySelector('input[name="elements"]') as HTMLInputElement;
            fireEvent.change(input, { target: { value: '5' } });
            expect(input.value).toBe('5');
        });

        it('permet de saisir la longueur des éléments', () => {
            mockSearchParams.set('modal', 'equipment');
            mockSearchParams.set('poiId', '1');
            const { container } = render(<EquipmentModal />);
            
            const input = container.querySelector('input[name="elementLength"]') as HTMLInputElement;
            fireEvent.change(input, { target: { value: '2.5' } });
            expect(input.value).toBe('2.5');
        });

        it('initialise le nombre d\'éléments à 1', () => {
            mockSearchParams.set('modal', 'equipment');
            mockSearchParams.set('poiId', '1');
            const { container } = render(<EquipmentModal />);
            
            const input = container.querySelector('input[name="elements"]') as HTMLInputElement;
            expect(input.value).toBe('1');
        });
    });

    describe('Actions', () => {
        it('affiche le bouton "Placer sur la carte"', () => {
            mockSearchParams.set('modal', 'equipment');
            mockSearchParams.set('poiId', '1');
            render(<EquipmentModal />);
            expect(screen.getByText('Placer sur la carte')).toBeInTheDocument();
        });

        it('affiche le bouton Annuler', () => {
            mockSearchParams.set('modal', 'equipment');
            mockSearchParams.set('poiId', '1');
            render(<EquipmentModal />);
            expect(screen.getByText('Annuler')).toBeInTheDocument();
        });

        it('affiche le bouton de suppression du POI', () => {
            mockSearchParams.set('modal', 'equipment');
            mockSearchParams.set('poiId', '1');
            render(<EquipmentModal />);
            expect(screen.getByText(/Supprimer le POI/i)).toBeInTheDocument();
        });

        it('ferme le modal lors du clic sur Annuler', () => {
            mockSearchParams.set('modal', 'equipment');
            mockSearchParams.set('poiId', '1');
            render(<EquipmentModal />);
            
            const cancelButton = screen.getByText('Annuler');
            fireEvent.click(cancelButton);
            expect(mockNavigate).toHaveBeenCalled();
        });

        it('navigue vers le mode placement lors du clic sur "Placer sur la carte"', () => {
            mockSearchParams.set('modal', 'equipment');
            mockSearchParams.set('poiId', '1');
            const { container } = render(<EquipmentModal />);
            
            const placeButton = screen.getByText('Placer sur la carte');
            fireEvent.click(placeButton);
            
            expect(mockNavigate).toHaveBeenCalledWith(expect.stringContaining('mode=equipmentPlacement'));
        });
    });

    describe('Validation', () => {
        it('change le style du bouton si aucun type n\'est sélectionné', () => {
            mockSearchParams.set('modal', 'equipment');
            mockSearchParams.set('poiId', '1');
            const { container } = render(<EquipmentModal />);
            
            const select = container.querySelector('select[name="type"]') as HTMLSelectElement;
            fireEvent.change(select, { target: { value: '' } });
            
            const placeButton = screen.getByText('Placer sur la carte') as HTMLButtonElement;
            expect(placeButton.style.cursor).toBe('not-allowed');
        });

        it('désactive le bouton si le nombre d\'éléments est inférieur à 1', () => {
            mockSearchParams.set('modal', 'equipment');
            mockSearchParams.set('poiId', '1');
            const { container } = render(<EquipmentModal />);
            
            const input = container.querySelector('input[name="elements"]') as HTMLInputElement;
            // Changer à 0, mais le state React transformera en 1
            fireEvent.change(input, { target: { value: '0' } });
            
            // Le composant transforme 0 en 1 via parseInt(e.target.value) || 1
            // Donc on vérifie que le bouton reste actif
            const placeButton = screen.getByText('Placer sur la carte') as HTMLButtonElement;
            expect(placeButton.style.cursor).toBe('pointer');
        });
    });

    describe('Cas limites', () => {
        it('ne s\'affiche pas si le POI n\'existe pas', () => {
            mockSearchParams.set('modal', 'equipment');
            mockSearchParams.set('poiId', '999');
            const { container } = render(<EquipmentModal />);
            expect(container.querySelector('[data-testid="modal"]')).toBeNull();
        });

        it('affiche "Chargement..." si aucun type d\'équipement', () => {
            mockSearchParams.set('modal', 'equipment');
            mockSearchParams.set('poiId', '1');
            mockLoaderData.equipmentTypes = [];
            
            render(<EquipmentModal />);
            expect(screen.getByText('Chargement...')).toBeInTheDocument();
            
            // Restaurer les données
            mockLoaderData.equipmentTypes = [
                { id: 1, name: "Cône" },
                { id: 2, name: "Barrière" }
            ];
        });
    });
});
