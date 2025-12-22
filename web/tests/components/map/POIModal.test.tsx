import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { POIModal } from '~/components/map/POIModal';

// Mock React Router
const mockSetSearchParams = vi.fn();
const mockSearchParams = new URLSearchParams();
const mockNavigation = { state: 'idle' };

vi.mock('react-router', () => ({
    Form: ({ children }: any) => <form>{children}</form>,
    useSearchParams: () => [mockSearchParams, mockSetSearchParams],
    useNavigation: () => mockNavigation
}));

vi.mock('~/components/common/DraggableModal', () => ({
    DraggableModal: ({ children, isOpen, title }: any) => 
        isOpen ? <div data-testid="modal" role="dialog"><h2>{title}</h2>{children}</div> : null
}));

vi.mock('~/components/map/utils/reverseGeocoding', () => ({
    findNearestAddress: vi.fn(() => 'Rue de la Paix')
}));

describe('POIModal', () => {
    const mockOsmFeatures = {
        features: [
            { geometry: { coordinates: [7.7455, 48.5839] }, properties: { name: "Rue de la Paix" } }
        ]
    };

    beforeEach(() => {
        vi.clearAllMocks();
        mockSearchParams.delete('poiModal');
        mockSearchParams.delete('poiLat');
        mockSearchParams.delete('poiLon');
        mockSearchParams.delete('eventId');
    });

    describe('Rendu et affichage', () => {
        it('ne s\'affiche pas quand poiModal !== true', () => {
            const { container } = render(<POIModal osmFeatures={mockOsmFeatures} />);
            expect(container.querySelector('[data-testid="modal"]')).toBeNull();
        });

        it('s\'affiche quand poiModal=true', () => {
            mockSearchParams.set('poiModal', 'true');
            mockSearchParams.set('poiLat', '48.5839');
            mockSearchParams.set('poiLon', '7.7455');
            
            render(<POIModal osmFeatures={mockOsmFeatures} />);
            expect(screen.getByRole('dialog')).toBeInTheDocument();
            expect(screen.getByText('Créer un point d\'intérêt')).toBeInTheDocument();
        });

        it('affiche les coordonnées GPS', () => {
            mockSearchParams.set('poiModal', 'true');
            mockSearchParams.set('poiLat', '48.583900');
            mockSearchParams.set('poiLon', '7.745500');
            
            render(<POIModal osmFeatures={mockOsmFeatures} />);
            expect(screen.getByText(/Lat: 48.583900/)).toBeInTheDocument();
            expect(screen.getByText(/Lon: 7.745500/)).toBeInTheDocument();
        });

        it('affiche l\'adresse détectée automatiquement', () => {
            mockSearchParams.set('poiModal', 'true');
            mockSearchParams.set('poiLat', '48.5839');
            mockSearchParams.set('poiLon', '7.7455');
            
            const { container } = render(<POIModal osmFeatures={mockOsmFeatures} />);
            const addressInput = container.querySelector('input[name="address"]') as HTMLInputElement;
            expect(addressInput.value).toBe('Rue de la Paix');
        });
    });

    describe('Formulaire', () => {
        it('affiche tous les champs du formulaire', () => {
            mockSearchParams.set('poiModal', 'true');
            mockSearchParams.set('poiLat', '48.5839');
            mockSearchParams.set('poiLon', '7.7455');
            
            const { container } = render(<POIModal osmFeatures={mockOsmFeatures} />);
            
            expect(container.querySelector('input[name="name"]')).toBeInTheDocument();
            expect(container.querySelector('input[name="address"]')).toBeInTheDocument();
            expect(container.querySelector('textarea[name="comment"]')).toBeInTheDocument();
            expect(container.querySelector('input[name="lat"]')).toBeInTheDocument();
            expect(container.querySelector('input[name="lon"]')).toBeInTheDocument();
        });

        it('permet de saisir le nom du lieu', () => {
            mockSearchParams.set('poiModal', 'true');
            mockSearchParams.set('poiLat', '48.5839');
            mockSearchParams.set('poiLon', '7.7455');
            
            const { container } = render(<POIModal osmFeatures={mockOsmFeatures} />);
            const nameInput = container.querySelector('input[name="name"]') as HTMLInputElement;
            
            fireEvent.change(nameInput, { target: { value: 'Place Kléber' } });
            expect(nameInput.value).toBe('Place Kléber');
        });

        it('permet de modifier l\'adresse', () => {
            mockSearchParams.set('poiModal', 'true');
            mockSearchParams.set('poiLat', '48.5839');
            mockSearchParams.set('poiLon', '7.7455');
            
            const { container } = render(<POIModal osmFeatures={mockOsmFeatures} />);
            const addressInput = container.querySelector('input[name="address"]') as HTMLInputElement;
            
            fireEvent.change(addressInput, { target: { value: 'Rue modifiée' } });
            expect(addressInput.value).toBe('Rue modifiée');
        });

        it('permet de saisir un commentaire', () => {
            mockSearchParams.set('poiModal', 'true');
            mockSearchParams.set('poiLat', '48.5839');
            mockSearchParams.set('poiLon', '7.7455');
            
            const { container } = render(<POIModal osmFeatures={mockOsmFeatures} />);
            const commentInput = container.querySelector('textarea[name="comment"]') as HTMLTextAreaElement;
            
            fireEvent.change(commentInput, { target: { value: 'Commentaire test' } });
            expect(commentInput.value).toBe('Commentaire test');
        });

        it('inclut les coordonnées en champs cachés', () => {
            mockSearchParams.set('poiModal', 'true');
            mockSearchParams.set('poiLat', '48.5839');
            mockSearchParams.set('poiLon', '7.7455');
            
            const { container } = render(<POIModal osmFeatures={mockOsmFeatures} />);
            
            const latInput = container.querySelector('input[name="lat"]') as HTMLInputElement;
            const lonInput = container.querySelector('input[name="lon"]') as HTMLInputElement;
            
            expect(latInput.value).toBe('48.5839');
            expect(lonInput.value).toBe('7.7455');
        });

        it('inclut l\'eventId si présent dans searchParams', () => {
            mockSearchParams.set('poiModal', 'true');
            mockSearchParams.set('poiLat', '48.5839');
            mockSearchParams.set('poiLon', '7.7455');
            mockSearchParams.set('eventId', '123');
            
            const { container } = render(<POIModal osmFeatures={mockOsmFeatures} />);
            const eventIdInput = container.querySelector('input[name="eventId"]') as HTMLInputElement;
            
            expect(eventIdInput).toBeInTheDocument();
            expect(eventIdInput.value).toBe('123');
        });
    });

    describe('Actions', () => {
        it('affiche le bouton "Créer le point d\'intérêt"', () => {
            mockSearchParams.set('poiModal', 'true');
            mockSearchParams.set('poiLat', '48.5839');
            mockSearchParams.set('poiLon', '7.7455');
            
            render(<POIModal osmFeatures={mockOsmFeatures} />);
            expect(screen.getByText('Créer le point d\'intérêt')).toBeInTheDocument();
        });

        it('affiche le bouton Annuler', () => {
            mockSearchParams.set('poiModal', 'true');
            mockSearchParams.set('poiLat', '48.5839');
            mockSearchParams.set('poiLon', '7.7455');
            
            render(<POIModal osmFeatures={mockOsmFeatures} />);
            expect(screen.getByText('Annuler')).toBeInTheDocument();
        });

        it('ferme le modal lors du clic sur Annuler', () => {
            mockSearchParams.set('poiModal', 'true');
            mockSearchParams.set('poiLat', '48.5839');
            mockSearchParams.set('poiLon', '7.7455');
            
            render(<POIModal osmFeatures={mockOsmFeatures} />);
            
            const cancelButton = screen.getByText('Annuler');
            fireEvent.click(cancelButton);
            
            expect(mockSetSearchParams).toHaveBeenCalled();
        });

        it('affiche "Création..." pendant la soumission', () => {
            mockSearchParams.set('poiModal', 'true');
            mockSearchParams.set('poiLat', '48.5839');
            mockSearchParams.set('poiLon', '7.7455');
            mockNavigation.state = 'submitting';
            
            render(<POIModal osmFeatures={mockOsmFeatures} />);
            expect(screen.getByText('Création...')).toBeInTheDocument();
            
            // Restaurer l'état
            mockNavigation.state = 'idle';
        });

        it('désactive le bouton de soumission pendant la soumission', () => {
            mockSearchParams.set('poiModal', 'true');
            mockSearchParams.set('poiLat', '48.5839');
            mockSearchParams.set('poiLon', '7.7455');
            mockNavigation.state = 'submitting';
            
            render(<POIModal osmFeatures={mockOsmFeatures} />);
            const submitButton = screen.getByText('Création...') as HTMLButtonElement;
            expect(submitButton.disabled).toBe(true);
            
            // Restaurer l'état
            mockNavigation.state = 'idle';
        });
    });

    describe('Géocodage', () => {
        it('affiche une adresse vide si aucune coordonnée', () => {
            mockSearchParams.set('poiModal', 'true');
            
            const { container } = render(<POIModal osmFeatures={mockOsmFeatures} />);
            const addressInput = container.querySelector('input[name="address"]') as HTMLInputElement;
            expect(addressInput.value).toBe('');
        });

        it('affiche une adresse vide si pas de features OSM', () => {
            mockSearchParams.set('poiModal', 'true');
            mockSearchParams.set('poiLat', '48.5839');
            mockSearchParams.set('poiLon', '7.7455');
            
            const { container } = render(<POIModal osmFeatures={null} />);
            const addressInput = container.querySelector('input[name="address"]') as HTMLInputElement;
            expect(addressInput.value).toBe('');
        });
    });

    describe('Réinitialisation', () => {
        it('réinitialise le formulaire à la fermeture', () => {
            mockSearchParams.set('poiModal', 'true');
            mockSearchParams.set('poiLat', '48.5839');
            mockSearchParams.set('poiLon', '7.7455');
            
            const { container, rerender } = render(<POIModal osmFeatures={mockOsmFeatures} />);
            
            // Remplir le formulaire
            const nameInput = container.querySelector('input[name="name"]') as HTMLInputElement;
            fireEvent.change(nameInput, { target: { value: 'Test' } });
            
            // Fermer le modal
            mockSearchParams.delete('poiModal');
            rerender(<POIModal osmFeatures={mockOsmFeatures} />);
            
            // Réouvrir
            mockSearchParams.set('poiModal', 'true');
            rerender(<POIModal osmFeatures={mockOsmFeatures} />);
            
            const newNameInput = container.querySelector('input[name="name"]') as HTMLInputElement;
            expect(newNameInput?.value || '').toBe('');
        });
    });
});
