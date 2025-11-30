import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { EventSelector } from '../../../app/components/map/EventSelector';
import { BrowserRouter } from 'react-router';

const mockEvents = [
    { id: 1, name: 'Marché de Noël', date: '2025-12-25' },
    { id: 2, name: 'Marathon', date: '2025-10-15' },
    { id: 3, name: 'Fête de la Musique', date: '2025-06-21' }
];

describe('EventSelector', () => {
    it('affiche "Tous les projets" par défaut', () => {
        render(
            <BrowserRouter>
                <EventSelector 
                    events={mockEvents} 
                    selectedEventId={null} 
                    onEventChange={() => {}} 
                />
            </BrowserRouter>
        );

        expect(screen.getByText('Tous les projets')).toBeInTheDocument();
    });

    it('affiche le nom du projet sélectionné', () => {
        render(
            <BrowserRouter>
                <EventSelector 
                    events={mockEvents} 
                    selectedEventId={1} 
                    onEventChange={() => {}} 
                />
            </BrowserRouter>
        );

        expect(screen.getByText('Marché de Noël')).toBeInTheDocument();
    });

    it('affiche tous les projets dans la liste', () => {
        render(
            <BrowserRouter>
                <EventSelector 
                    events={mockEvents} 
                    selectedEventId={null} 
                    onEventChange={() => {}} 
                />
            </BrowserRouter>
        );

        const select = screen.getByRole('combobox');
        expect(select).toBeInTheDocument();
        
        // Vérifier que tous les projets sont présents
        expect(screen.getByText('Tous les projets')).toBeInTheDocument();
        mockEvents.forEach(event => {
            expect(screen.getByText(event.name)).toBeInTheDocument();
        });
    });

    it('appelle onEventChange lors de la sélection', () => {
        const handleChange = vi.fn();
        
        render(
            <BrowserRouter>
                <EventSelector 
                    events={mockEvents} 
                    selectedEventId={null} 
                    onEventChange={handleChange} 
                />
            </BrowserRouter>
        );

        const select = screen.getByRole('combobox');
        fireEvent.change(select, { target: { value: '1' } });

        expect(handleChange).toHaveBeenCalledWith(1);
    });

    it('appelle onEventChange avec null pour "Tous"', () => {
        const handleChange = vi.fn();
        
        render(
            <BrowserRouter>
                <EventSelector 
                    events={mockEvents} 
                    selectedEventId={1} 
                    onEventChange={handleChange} 
                />
            </BrowserRouter>
        );

        const select = screen.getByRole('combobox');
        fireEvent.change(select, { target: { value: '' } });

        expect(handleChange).toHaveBeenCalledWith(null);
    });

    it('est positionné en haut à gauche', () => {
        const { container } = render(
            <BrowserRouter>
                <EventSelector 
                    events={mockEvents} 
                    selectedEventId={null} 
                    onEventChange={() => {}} 
                />
            </BrowserRouter>
        );

        const wrapper = container.firstChild as HTMLElement;
        expect(wrapper.style.position).toBe('absolute');
        expect(wrapper.style.top).toBe('10px');
        expect(wrapper.style.left).toBe('10px');
    });
});
