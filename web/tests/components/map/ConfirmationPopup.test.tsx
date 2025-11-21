import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ConfirmationPopup } from "../../../app/components/map/ConfirmationPopup";

describe('ConfirmationPopup', () => {
  it('n\'affiche rien quand isOpen est false', () => {
    const { container } = render(
      <ConfirmationPopup
        isOpen={false}
        onAddAnother={() => {}}
        onFinish={() => {}}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it('affiche le popup quand isOpen est true', () => {
    render(
      <ConfirmationPopup
        isOpen={true}
        onAddAnother={() => {}}
        onFinish={() => {}}
      />
    );

    expect(screen.getByText(/équipement enregistré/i)).toBeInTheDocument();
  });

  it('affiche les deux boutons d\'action', () => {
    render(
      <ConfirmationPopup
        isOpen={true}
        onAddAnother={() => {}}
        onFinish={() => {}}
      />
    );

    expect(screen.getByText(/ajouter un autre/i)).toBeInTheDocument();
    expect(screen.getByText(/terminer/i)).toBeInTheDocument();
  });
});
