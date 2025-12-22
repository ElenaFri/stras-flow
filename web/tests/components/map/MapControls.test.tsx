import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { MapControls } from '../../../app/components/map/MapControls';
import { BrowserRouter } from 'react-router';

// Mock des composants enfants
vi.mock('../../../app/components/export/ExportButton', () => ({
    ExportButton: () => <div data-testid="export-button">Export Button</div>
}));

vi.mock('../../../app/components/export/ExportPDFEquipmentButton', () => ({
    ExportPDFEquipmentButton: ({ mapInstance }: { mapInstance?: any }) => (
        <div data-testid="pdf-export-button" data-map-instance={mapInstance ? 'present' : 'absent'}>
            PDF Export Button
        </div>
    )
}));

describe('MapControls', () => {
    const renderWithRouter = (ui: React.ReactElement) => {
        return render(<BrowserRouter>{ui}</BrowserRouter>);
    };

    it('rend le bouton d\'export PDF', () => {
        const { getByTestId } = renderWithRouter(<MapControls />);
        expect(getByTestId('pdf-export-button')).toBeInTheDocument();
    });

    it('rend le bouton d\'export Excel', () => {
        const { getByTestId } = renderWithRouter(<MapControls />);
        expect(getByTestId('export-button')).toBeInTheDocument();
    });

    it('passe l\'instance de carte au bouton PDF', () => {
        const mockMap = { getCenter: vi.fn() };
        const { getByTestId } = renderWithRouter(<MapControls mapInstance={mockMap} />);
        const pdfButton = getByTestId('pdf-export-button');
        expect(pdfButton.getAttribute('data-map-instance')).toBe('present');
    });

    it('gère l\'absence d\'instance de carte', () => {
        const { getByTestId } = renderWithRouter(<MapControls />);
        const pdfButton = getByTestId('pdf-export-button');
        expect(pdfButton.getAttribute('data-map-instance')).toBe('absent');
    });

    it('rend les deux boutons d\'export ensemble', () => {
        const { getByTestId } = renderWithRouter(<MapControls />);
        expect(getByTestId('pdf-export-button')).toBeInTheDocument();
        expect(getByTestId('export-button')).toBeInTheDocument();
    });
});
