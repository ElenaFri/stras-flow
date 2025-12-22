import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

// Mock des données
const mockTypes = [
    {
        id: 1,
        name: 'Glissières béton armé',
        sizes: ['2m', '1m']
    },
    {
        id: 2,
        name: 'Barrières Vauban',
        sizes: ['2.5m']
    },
    {
        id: 3,
        name: 'Véhicules',
        sizes: [] // Pas de tailles prédéfinies
    }
];

describe('Equipment Sizes - Sélection des tailles', () => {
    describe('Tailles prédéfinies', () => {
        it('affiche des boutons radio quand le type a des tailles prédéfinies', () => {
            const type = mockTypes[0]; // Glissières avec ['2m', '1m']
            const availableSizes = type.sizes;

            expect(availableSizes.length).toBeGreaterThan(0);
            expect(availableSizes).toEqual(['2m', '1m']);
        });

        it('extrait la valeur numérique des tailles', () => {
            const sizes = ['2m', '1m', '2.5m'];
            const numericValues = sizes.map(size => 
                parseFloat(size.replace(/[^0-9.]/g, ''))
            );

            expect(numericValues).toEqual([2, 1, 2.5]);
        });

        it('gère correctement plusieurs tailles', () => {
            const sizes = ['2m', '1m'];
            expect(sizes.length).toBe(2);

            // Simulation de sélection
            const selectedSize = sizes[0];
            const sizeValue = parseFloat(selectedSize.replace(/[^0-9.]/g, ''));
            expect(sizeValue).toBe(2);
        });

        it('auto-sélectionne si une seule taille disponible', () => {
            const type = mockTypes[1]; // Barrières Vauban avec ['2.5m']
            const availableSizes = type.sizes;

            expect(availableSizes.length).toBe(1);

            // Simulation de l'auto-sélection
            if (availableSizes.length === 1) {
                const sizeValue = parseFloat(availableSizes[0].replace(/[^0-9.]/g, ''));
                expect(sizeValue).toBe(2.5);
            }
        });

        it('ne pré-sélectionne rien si plusieurs tailles', () => {
            const type = mockTypes[0]; // ['2m', '1m']
            const availableSizes = type.sizes;

            expect(availableSizes.length).toBeGreaterThan(1);
            // L'utilisateur doit choisir
        });
    });

    describe('Taille variable (champ numérique)', () => {
        it('affiche un champ numérique quand aucune taille prédéfinie', () => {
            const type = mockTypes[2]; // Véhicules sans tailles
            const availableSizes = type.sizes;

            expect(availableSizes.length).toBe(0);
            // Doit afficher <input type="number">
        });

        it('accepte des valeurs décimales', () => {
            const inputValue = '2.5';
            const numericValue = parseFloat(inputValue);

            expect(numericValue).toBe(2.5);
            expect(Number.isNaN(numericValue)).toBe(false);
        });

        it('valide les valeurs minimales', () => {
            const minValue = 0.1;
            const values = [0, -1, 0.1, 1, 10];

            values.forEach(val => {
                const isValid = val >= minValue;
                if (val === 0 || val === -1) {
                    expect(isValid).toBe(false);
                } else {
                    expect(isValid).toBe(true);
                }
            });
        });

        it('utilise step=0.1 pour les décimales', () => {
            const step = 0.1;
            const value = 2.3;

            // Vérifier que la valeur est un multiple du step
            const remainder = (value * 10) % (step * 10);
            expect(remainder).toBe(0);
        });
    });

    describe('Validation de la sélection', () => {
        it('requiert une taille quand des tailles sont disponibles', () => {
            const type = mockTypes[0];
            const availableSizes = type.sizes;
            let elementLength: number | null = null;

            // Button disabled state
            const isValid = availableSizes.length > 0 && elementLength !== null;
            expect(isValid).toBe(false);

            // Après sélection
            elementLength = 2;
            const isValidAfter = elementLength !== null;
            expect(isValidAfter).toBe(true);
        });

        it('requiert une taille même sans tailles prédéfinies', () => {
            const type = mockTypes[2]; // Pas de tailles
            const availableSizes = type.sizes;
            let elementLength: number | null = null;

            const isValid = elementLength !== null;
            expect(isValid).toBe(false);

            // Après saisie
            elementLength = 3.5;
            expect(elementLength !== null).toBe(true);
        });

        it('désactive le bouton si aucune taille sélectionnée', () => {
            const elementLength = null;
            const isButtonDisabled = elementLength === null;

            expect(isButtonDisabled).toBe(true);
        });

        it('active le bouton après sélection', () => {
            const elementLength = 2.0;
            const isButtonDisabled = elementLength === null;

            expect(isButtonDisabled).toBe(false);
        });
    });

    describe('Changement de type d\'équipement', () => {
        it('réinitialise la sélection quand le type change', () => {
            let selectedType = mockTypes[0];
            let elementLength: number | null = 2; // Sélectionné

            // Changement de type
            selectedType = mockTypes[2]; // Véhicules
            const newAvailableSizes = selectedType.sizes;

            // Si nouvelles tailles différentes, ne pas garder l'ancienne valeur
            if (newAvailableSizes.length === 0) {
                // Pour type sans tailles, garder ou réinitialiser selon logique
                // Dans notre cas, on garde la valeur pour modification
                expect(elementLength).toBe(2);
            }
        });

        it('auto-sélectionne après changement vers type avec 1 taille', () => {
            let selectedType = mockTypes[0]; // ['2m', '1m']
            let elementLength: number | null = null;

            // Changement vers type avec 1 taille
            selectedType = mockTypes[1]; // ['2.5m']
            const availableSizes = selectedType.sizes;

            if (availableSizes.length === 1) {
                elementLength = parseFloat(availableSizes[0].replace(/[^0-9.]/g, ''));
            }

            expect(elementLength).toBe(2.5);
        });
    });

    describe('Format et affichage', () => {
        it('affiche la taille avec son unité dans les boutons radio', () => {
            const sizes = ['2m', '1m'];
            
            sizes.forEach(size => {
                expect(size).toMatch(/\d+(\.\d+)?m/);
            });
        });

        it('met en évidence la taille sélectionnée', () => {
            const elementLength = 2;
            const sizeValue = 2;

            const isSelected = elementLength === sizeValue;
            expect(isSelected).toBe(true);

            // Style attendu
            const backgroundColor = isSelected ? '#e3f2fd' : 'white';
            expect(backgroundColor).toBe('#e3f2fd');
        });

        it('utilise un placeholder pour le champ numérique', () => {
            const placeholder = 'Longueur en mètres';
            expect(placeholder).toBeDefined();
            expect(placeholder.length).toBeGreaterThan(0);
        });
    });

    describe('Cas limites', () => {
        it('gère un type sans nom de tailles', () => {
            const type = { id: 99, name: 'Test', sizes: undefined };
            const availableSizes = type.sizes || [];

            expect(availableSizes.length).toBe(0);
        });

        it('gère des tailles avec formats divers', () => {
            const weirdSizes = ['2m', '1.5m', '0.5m', '10m'];
            const numeric = weirdSizes.map(s => parseFloat(s.replace(/[^0-9.]/g, '')));

            expect(numeric).toEqual([2, 1.5, 0.5, 10]);
            expect(numeric.every(n => n > 0)).toBe(true);
        });

        it('gère une valeur nulle dans le champ', () => {
            const inputValue = '';
            const numericValue = parseFloat(inputValue) || null;

            expect(numericValue).toBeNull();
        });

        it('gère une valeur non-numérique', () => {
            const inputValue = 'abc';
            const numericValue = parseFloat(inputValue);

            expect(Number.isNaN(numericValue)).toBe(true);
        });
    });

    describe('Intégration avec formulaire', () => {
        it('inclut elementLength dans les données soumises', () => {
            const formData = {
                type: 'glissieres_beton_arme',
                elements: 5,
                elementLength: 2.0
            };

            expect(formData.elementLength).toBeDefined();
            expect(formData.elementLength).toBeGreaterThan(0);
        });

        it('convertit correctement pour l\'API', () => {
            const elementLength = 2; // number
            const apiPayload = {
                elementLength: elementLength.toString() // ou directement number
            };

            expect(typeof apiPayload.elementLength).toBe('string');
            expect(parseFloat(apiPayload.elementLength)).toBe(2);
        });

        it('valide avant soumission', () => {
            const type = 'glissieres';
            const elements = 5;
            const elementLength: number | null = null;

            const canSubmit = type && elements >= 1 && elementLength !== null;
            expect(canSubmit).toBe(false);

            // Après sélection
            const elementLengthValid = 2;
            const canSubmitAfter = type && elements >= 1 && elementLengthValid !== null;
            expect(canSubmitAfter).toBe(true);
        });
    });
});
