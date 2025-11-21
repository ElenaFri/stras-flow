import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SearchBar } from '../../../app/components/map/SearchBar';

describe('SearchBar', () => {
  it('affiche le champ de recherche', () => {
    render(
      <SearchBar
        searchTerm=""
        onSearchChange={() => {}}
        onSubmit={() => {}}
        onClear={() => {}}
      />
    );

    const input = screen.getByPlaceholderText(/pharmacie/i);
    expect(input).toBeInTheDocument();
  });

  it('appelle onSearchChange quand on tape du texte', () => {
    let value = '';
    const handleChange = (newValue: string) => {
      value = newValue;
    };

    render(
      <SearchBar
        searchTerm={value}
        onSearchChange={handleChange}
        onSubmit={() => {}}
        onClear={() => {}}
      />
    );

    const input = screen.getByPlaceholderText(/pharmacie/i);
    fireEvent.change(input, { target: { value: 'test' } });

    expect(value).toBe('test');
  });

  it('affiche le bouton clear quand il y a du texte', () => {
    render(
      <SearchBar
        searchTerm="test"
        onSearchChange={() => {}}
        onSubmit={() => {}}
        onClear={() => {}}
      />
    );

    const clearButton = screen.getByText('✕');
    expect(clearButton).toBeInTheDocument();
  });

  it('n\'affiche pas le bouton clear quand le champ est vide', () => {
    render(
      <SearchBar
        searchTerm=""
        onSearchChange={() => {}}
        onSubmit={() => {}}
        onClear={() => {}}
      />
    );

    const clearButton = screen.queryByText('✕');
    expect(clearButton).not.toBeInTheDocument();
  });

  it('appelle onClear quand on clique sur le bouton clear', () => {
    let cleared = false;
    const handleClear = () => {
      cleared = true;
    };

    render(
      <SearchBar
        searchTerm="test"
        onSearchChange={() => {}}
        onSubmit={() => {}}
        onClear={handleClear}
      />
    );

    const clearButton = screen.getByText('✕');
    fireEvent.click(clearButton);

    expect(cleared).toBe(true);
  });

  it('appelle onSubmit quand on soumet le formulaire', () => {
    let submitted = false;
    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      submitted = true;
    };

    render(
      <SearchBar
        searchTerm="test"
        onSearchChange={() => {}}
        onSubmit={handleSubmit}
        onClear={() => {}}
      />
    );

    const form = screen.getByRole('textbox').closest('form')!;
    fireEvent.submit(form);

    expect(submitted).toBe(true);
  });
});
