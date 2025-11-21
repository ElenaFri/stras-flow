import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { POIModal } from './POIModal';

describe('POIModal', () => {
  const defaultModal = {
    isOpen: false,
    coordinates: null,
    name: '',
    address: '',
    comment: '',
  };

  it('n\'affiche rien quand isOpen est false', () => {
    const { container } = render(
      <POIModal
        modal={defaultModal}
        onUpdate={() => {}}
        onSubmit={() => {}}
        onCancel={() => {}}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it('affiche le modal quand isOpen est true', () => {
    render(
      <POIModal
        modal={{ ...defaultModal, isOpen: true }}
        onUpdate={() => {}}
        onSubmit={() => {}}
        onCancel={() => {}}
      />
    );

    expect(screen.getByText(/Nouveau point d'intérêt/i)).toBeInTheDocument();
  });

  it('affiche les coordonnées', () => {
    render(
      <POIModal
        modal={{ ...defaultModal, isOpen: true, coordinates: [7.75, 48.58] }}
        onUpdate={() => {}}
        onSubmit={() => {}}
        onCancel={() => {}}
      />
    );

    expect(screen.getByText(/7\.75/)).toBeInTheDocument();
    expect(screen.getByText(/48\.58/)).toBeInTheDocument();
  });

  it('permet de modifier le nom', () => {
    const handleUpdate = vi.fn();
    render(
      <POIModal
        modal={{ ...defaultModal, isOpen: true }}
        onUpdate={handleUpdate}
        onSubmit={() => {}}
        onCancel={() => {}}
      />
    );

    const input = screen.getByLabelText(/Nom/i);
    fireEvent.change(input, { target: { value: 'Pharmacie Centrale' } });

    expect(handleUpdate).toHaveBeenCalled();
  });

  it('permet de modifier l\'adresse', () => {
    const handleUpdate = vi.fn();
    render(
      <POIModal
        modal={{ ...defaultModal, isOpen: true }}
        onUpdate={handleUpdate}
        onSubmit={() => {}}
        onCancel={() => {}}
      />
    );

    const input = screen.getByLabelText(/Adresse/i);
    fireEvent.change(input, { target: { value: 'Rue de la Paix' } });

    expect(handleUpdate).toHaveBeenCalled();
  });

  it('permet de modifier le commentaire', () => {
    const handleUpdate = vi.fn();
    render(
      <POIModal
        modal={{ ...defaultModal, isOpen: true }}
        onUpdate={handleUpdate}
        onSubmit={() => {}}
        onCancel={() => {}}
      />
    );

    const textarea = screen.getByLabelText(/Commentaire/i);
    fireEvent.change(textarea, { target: { value: 'Ouvert 24/7' } });

    expect(handleUpdate).toHaveBeenCalled();
  });

  it('appelle onSubmit quand on valide', () => {
    const handleSubmit = vi.fn();
    render(
      <POIModal
        modal={{ 
          ...defaultModal, 
          isOpen: true, 
          name: 'Test POI',
          coordinates: [7.75, 48.58]
        }}
        onUpdate={() => {}}
        onSubmit={handleSubmit}
        onCancel={() => {}}
      />
    );

    const button = screen.getByText(/Créer le point/i);
    fireEvent.click(button);

    expect(handleSubmit).toHaveBeenCalled();
  });

  it('appelle onCancel quand on annule', () => {
    const handleCancel = vi.fn();
    render(
      <POIModal
        modal={{ ...defaultModal, isOpen: true }}
        onUpdate={() => {}}
        onSubmit={() => {}}
        onCancel={handleCancel}
      />
    );

    const button = screen.getByText(/Annuler/i);
    fireEvent.click(button);

    expect(handleCancel).toHaveBeenCalled();
  });

  it('désactive le bouton de création si pas de nom', () => {
    render(
      <POIModal
        modal={{ ...defaultModal, isOpen: true, coordinates: [7.75, 48.58] }}
        onUpdate={() => {}}
        onSubmit={() => {}}
        onCancel={() => {}}
      />
    );

    const button = screen.getByText(/Créer le point/i);
    expect(button).toBeDisabled();
  });

  it('désactive le bouton de création si pas de coordonnées', () => {
    render(
      <POIModal
        modal={{ ...defaultModal, isOpen: true, name: 'Test' }}
        onUpdate={() => {}}
        onSubmit={() => {}}
        onCancel={() => {}}
      />
    );

    const button = screen.getByText(/Créer le point/i);
    expect(button).toBeDisabled();
  });
});
