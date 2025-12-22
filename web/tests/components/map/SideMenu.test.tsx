import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SideMenu } from '~/components/map/SideMenu';

// Mock React Router
const mockNavigate = vi.fn();
const mockLocation = { pathname: '/map' };
const mockSearchParams = new URLSearchParams();

vi.mock('react-router', () => ({
    Link: ({ children, to, style, onMouseEnter, onMouseLeave }: any) => (
        <a href={to} style={style} onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}>
            {children}
        </a>
    ),
    useLocation: () => mockLocation,
    useNavigate: () => mockNavigate,
    useSearchParams: () => [mockSearchParams, vi.fn()]
}));

// Mock lucide-react icons
vi.mock('lucide-react', () => ({
    Map: ({ size, color }: any) => <svg data-testid="map-icon" width={size} fill={color} />,
    Users: ({ size, color }: any) => <svg data-testid="users-icon" width={size} fill={color} />,
    CalendarCheck: ({ size, color }: any) => <svg data-testid="calendar-icon" width={size} fill={color} />,
    QrCode: ({ size, color }: any) => <svg data-testid="qr-icon" width={size} fill={color} />,
    ArrowLeft: ({ size, color }: any) => <svg data-testid="arrow-icon" width={size} fill={color} />,
    LogOut: ({ size, color }: any) => <svg data-testid="logout-icon" width={size} fill={color} />
}));

describe('SideMenu', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockLocation.pathname = '/map';
        mockSearchParams.delete('eventId');
        sessionStorage.clear();
    });

    describe('Rendu et affichage', () => {
        it('affiche tous les éléments du menu', () => {
            const { container } = render(<SideMenu />);
            const nav = container.querySelector('nav');
            
            // Étendre le menu pour voir les textes
            fireEvent.mouseEnter(nav!);
            
            expect(screen.getByText('Carte')).toBeInTheDocument();
            expect(screen.getByText('Équipes')).toBeInTheDocument();
            expect(screen.getByText('Plannings')).toBeInTheDocument();
            expect(screen.getByText('Envoi de données')).toBeInTheDocument();
            expect(screen.getByText('Export de données')).toBeInTheDocument();
        });

        it('affiche les icônes du menu', () => {
            render(<SideMenu />);
            
            expect(screen.getByTestId('map-icon')).toBeInTheDocument();
            expect(screen.getByTestId('users-icon')).toBeInTheDocument();
            expect(screen.getByTestId('calendar-icon')).toBeInTheDocument();
            expect(screen.getAllByTestId('qr-icon')).toHaveLength(2); // 2x QrCode
        });

        it('affiche les boutons Retour et Déconnexion', () => {
            const { container } = render(<SideMenu />);
            const nav = container.querySelector('nav');
            
            // Étendre le menu pour voir les textes
            fireEvent.mouseEnter(nav!);
            
            expect(screen.getByText('Retour')).toBeInTheDocument();
            expect(screen.getByText('Déconnexion')).toBeInTheDocument();
        });

        it('affiche les icônes des boutons en bas', () => {
            render(<SideMenu />);
            
            expect(screen.getByTestId('arrow-icon')).toBeInTheDocument();
            expect(screen.getByTestId('logout-icon')).toBeInTheDocument();
        });
    });

    describe('État réduit/étendu', () => {
        it('commence en mode réduit (60px)', () => {
            const { container } = render(<SideMenu />);
            const nav = container.querySelector('nav');
            
            expect(nav?.style.width).toBe('60px');
        });

        it('s\'étend au survol (200px)', () => {
            const { container } = render(<SideMenu />);
            const nav = container.querySelector('nav');
            
            fireEvent.mouseEnter(nav!);
            expect(nav?.style.width).toBe('200px');
        });

        it('se réduit quand la souris quitte le menu', () => {
            const { container } = render(<SideMenu />);
            const nav = container.querySelector('nav');
            
            fireEvent.mouseEnter(nav!);
            fireEvent.mouseLeave(nav!);
            expect(nav?.style.width).toBe('60px');
        });

        it('appelle onExpandedChange lors de l\'expansion', () => {
            const onExpandedChange = vi.fn();
            const { container } = render(<SideMenu onExpandedChange={onExpandedChange} />);
            const nav = container.querySelector('nav');
            
            fireEvent.mouseEnter(nav!);
            expect(onExpandedChange).toHaveBeenCalledWith(true);
        });

        it('appelle onExpandedChange lors de la réduction', () => {
            const onExpandedChange = vi.fn();
            const { container } = render(<SideMenu onExpandedChange={onExpandedChange} />);
            const nav = container.querySelector('nav');
            
            fireEvent.mouseEnter(nav!);
            fireEvent.mouseLeave(nav!);
            expect(onExpandedChange).toHaveBeenCalledWith(false);
        });
    });

    describe('Navigation active', () => {
        it('marque l\'élément actif avec un fond violet', () => {
            mockLocation.pathname = '/map';
            const { container } = render(<SideMenu />);
            
            const links = container.querySelectorAll('a');
            const carteLink = links[0]; // Premier lien = Carte
            
            expect(carteLink.style.backgroundColor).toBe('rgb(138, 51, 166)');
        });

        it('ne marque pas les éléments inactifs', () => {
            mockLocation.pathname = '/map';
            const { container } = render(<SideMenu />);
            
            const links = container.querySelectorAll('a');
            const equipesLink = links[1]; // Deuxième lien = Équipes
            
            expect(equipesLink.style.backgroundColor).toBe('transparent');
        });
    });

    describe('Gestion de l\'eventId', () => {
        it('ajoute eventId aux liens si présent dans searchParams', () => {
            mockSearchParams.set('eventId', '123');
            const { container } = render(<SideMenu />);
            
            const links = container.querySelectorAll('a');
            expect(links[0].getAttribute('href')).toBe('/map?eventId=123');
            expect(links[1].getAttribute('href')).toBe('/staff?eventId=123');
        });

        it('n\'ajoute pas eventId si absent de searchParams', () => {
            const { container } = render(<SideMenu />);
            
            const links = container.querySelectorAll('a');
            expect(links[0].getAttribute('href')).toBe('/map');
            expect(links[1].getAttribute('href')).toBe('/staff');
        });
    });

    describe('Actions des boutons', () => {
        it('navigue vers /projectSelection lors du clic sur Retour', () => {
            const { container } = render(<SideMenu />);
            const nav = container.querySelector('nav');
            
            // Étendre le menu
            fireEvent.mouseEnter(nav!);
            
            const retourButton = screen.getByText('Retour');
            fireEvent.click(retourButton);
            
            expect(mockNavigate).toHaveBeenCalledWith('/projectSelection');
        });

        it('déconnecte et navigue vers / lors du clic sur Déconnexion', () => {
            sessionStorage.setItem('authenticated', 'true');
            sessionStorage.setItem('selectedEventId', '123');
            
            const { container } = render(<SideMenu />);
            const nav = container.querySelector('nav');
            
            // Étendre le menu
            fireEvent.mouseEnter(nav!);
            
            const logoutButton = screen.getByText('Déconnexion');
            fireEvent.click(logoutButton);
            
            expect(sessionStorage.getItem('authenticated')).toBeNull();
            expect(sessionStorage.getItem('selectedEventId')).toBeNull();
            expect(mockNavigate).toHaveBeenCalledWith('/');
        });
    });

    describe('Style et apparence', () => {
        it('applique un fond sombre (#2C2C2C)', () => {
            const { container } = render(<SideMenu />);
            const nav = container.querySelector('nav');
            
            expect(nav?.style.backgroundColor).toBe('rgb(44, 44, 44)');
        });

        it('est en position fixe', () => {
            const { container } = render(<SideMenu />);
            const nav = container.querySelector('nav');
            
            expect(nav?.style.position).toBe('fixed');
            expect(nav?.style.left).toBe('0px');
            expect(nav?.style.top).toBe('0px');
        });

        it('a une hauteur de 100vh', () => {
            const { container } = render(<SideMenu />);
            const nav = container.querySelector('nav');
            
            expect(nav?.style.height).toBe('100vh');
        });

        it('a un z-index de 2500', () => {
            const { container } = render(<SideMenu />);
            const nav = container.querySelector('nav');
            
            expect(nav?.style.zIndex).toBe('2500');
        });

        it('affiche le bouton de déconnexion en rouge', () => {
            const { container } = render(<SideMenu />);
            const nav = container.querySelector('nav');
            
            // Étendre le menu
            fireEvent.mouseEnter(nav!);
            
            const logoutButton = screen.getByText('Déconnexion').closest('button');
            
            expect(logoutButton?.style.color).toBe('rgb(255, 107, 107)');
        });
    });

    describe('Interactions au survol', () => {
        it('change le fond au survol d\'un élément inactif', () => {
            mockLocation.pathname = '/map';
            const { container } = render(<SideMenu />);
            
            const links = container.querySelectorAll('a');
            const equipesLink = links[1];
            
            fireEvent.mouseEnter(equipesLink);
            expect(equipesLink.style.backgroundColor).toBe('rgb(60, 60, 60)');
            
            fireEvent.mouseLeave(equipesLink);
            expect(equipesLink.style.backgroundColor).toBe('transparent');
        });

        it('ne change pas le fond au survol de l\'élément actif', () => {
            mockLocation.pathname = '/map';
            const { container } = render(<SideMenu />);
            
            const links = container.querySelectorAll('a');
            const carteLink = links[0];
            
            fireEvent.mouseEnter(carteLink);
            expect(carteLink.style.backgroundColor).toBe('rgb(138, 51, 166)');
        });
    });
});
