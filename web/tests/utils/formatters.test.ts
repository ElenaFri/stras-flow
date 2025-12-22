import { describe, it, expect } from 'vitest';

/**
 * Tests pour les fonctions de formatage
 * - Dates (ISO, français, relatif)
 * - Nombres (décimaux, distances, quantités)
 * - Chaînes (capitalisation, trim, sanitization)
 */

describe('Formatage des données', () => {
    describe('Formatage des dates', () => {
        it('formate une date en ISO 8601', () => {
            const date = new Date('2025-01-15T10:30:00Z');
            const iso = date.toISOString();
            expect(iso).toBe('2025-01-15T10:30:00.000Z');
        });

        it('extrait la date sans l\'heure (YYYY-MM-DD)', () => {
            const dateStr = '2025-01-15T10:30:00Z';
            const dateOnly = dateStr.split('T')[0];
            expect(dateOnly).toBe('2025-01-15');
        });

        it('formate une date en français (DD/MM/YYYY)', () => {
            const date = new Date('2025-01-15');
            const formatted = date.toLocaleDateString('fr-FR');
            expect(formatted).toContain('15');
            expect(formatted).toContain('01');
            expect(formatted).toContain('2025');
        });

        it('valide le format ISO d\'une chaîne', () => {
            const dateStr = '2025-01-15';
            const isValidISO = /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
            expect(isValidISO).toBe(true);
        });

        it('rejette un format de date invalide', () => {
            const dateStr = '15/01/2025';
            const isValidISO = /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
            expect(isValidISO).toBe(false);
        });

        it('compare deux dates', () => {
            const date1 = new Date('2025-01-15');
            const date2 = new Date('2025-01-20');
            expect(date1 < date2).toBe(true);
        });

        it('vérifie qu\'une date de début est avant la date de fin', () => {
            const startDate = '2025-01-15';
            const endDate = '2025-01-20';
            const isValid = startDate < endDate;
            expect(isValid).toBe(true);
        });
    });

    describe('Formatage des nombres', () => {
        it('formate un nombre avec 2 décimales', () => {
            const num = 48.573456;
            const formatted = num.toFixed(2);
            expect(formatted).toBe('48.57');
        });

        it('formate un nombre avec séparateur de milliers (fr)', () => {
            const num = 1234567;
            const formatted = num.toLocaleString('fr-FR');
            expect(formatted).toContain('1');
            expect(formatted).toContain('234');
        });

        it('formate une distance en mètres', () => {
            const distanceMeters = 1234;
            const formatted = `${distanceMeters}m`;
            expect(formatted).toBe('1234m');
        });

        it('formate une distance en kilomètres', () => {
            const distanceMeters = 1500;
            const distanceKm = distanceMeters / 1000;
            const formatted = `${distanceKm.toFixed(1)}km`;
            expect(formatted).toBe('1.5km');
        });

        it('arrondit un nombre à l\'entier le plus proche', () => {
            const num = 48.7;
            const rounded = Math.round(num);
            expect(rounded).toBe(49);
        });

        it('formate un pourcentage', () => {
            const ratio = 0.753;
            const percentage = `${Math.round(ratio * 100)}%`;
            expect(percentage).toBe('75%');
        });
    });

    describe('Formatage des chaînes', () => {
        it('capitalise la première lettre', () => {
            const str = 'bonjour';
            const capitalized = str.charAt(0).toUpperCase() + str.slice(1);
            expect(capitalized).toBe('Bonjour');
        });

        it('supprime les espaces en début et fin', () => {
            const str = '  test  ';
            const trimmed = str.trim();
            expect(trimmed).toBe('test');
        });

        it('remplace les espaces multiples par un seul', () => {
            const str = 'test    multiple    spaces';
            const normalized = str.replace(/\s+/g, ' ');
            expect(normalized).toBe('test multiple spaces');
        });

        it('convertit en minuscules', () => {
            const str = 'TEST';
            const lower = str.toLowerCase();
            expect(lower).toBe('test');
        });

        it('convertit en majuscules', () => {
            const str = 'test';
            const upper = str.toUpperCase();
            expect(upper).toBe('TEST');
        });

        it('tronque une longue chaîne avec ellipse', () => {
            const str = 'Ceci est un très long texte qui doit être tronqué';
            const maxLength = 20;
            const truncated = str.length > maxLength 
                ? str.substring(0, maxLength) + '...' 
                : str;
            expect(truncated).toBe('Ceci est un très lon...');
            expect(truncated.length).toBeLessThanOrEqual(maxLength + 3);
        });

        it('génère un slug à partir d\'un nom', () => {
            const name = 'Barrière de sécurité';
            const slug = name
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/\s+/g, '_')
                .replace(/[^a-z0-9_]/g, '');
            expect(slug).toBe('barriere_de_securite');
        });
    });

    describe('Formatage des noms de types d\'équipement', () => {
        it('convertit un nom en identifiant backend-compatible', () => {
            const name = "Barrière de sécurité";
            const backendId = name
                .toLowerCase()
                .replace(/\s+/g, '_')
                .replace(/['éèê]/g, 'e');
            expect(backendId).toBe('barriere_de_securite');
        });

        it('gère les apostrophes', () => {
            const name = "Cône d'avertissement";
            const backendId = name
                .toLowerCase()
                .replace(/\s+/g, '_')
                .replace(/ô/g, 'o')
                .replace(/['éèê]/g, 'e');
            expect(backendId).toContain('cone');
        });

        it('gère les accents', () => {
            const name = 'Ruban de délimitation';
            const backendId = name
                .toLowerCase()
                .replace(/\s+/g, '_')
                .replace(/['éèê]/g, 'e');
            expect(backendId).toBe('ruban_de_delimitation');
        });
    });

    describe('Validation des chaînes', () => {
        it('détecte une chaîne vide après trim', () => {
            const str = '   ';
            const isEmpty = str.trim().length === 0;
            expect(isEmpty).toBe(true);
        });

        it('détecte une chaîne non vide', () => {
            const str = '  test  ';
            const isEmpty = str.trim().length === 0;
            expect(isEmpty).toBe(false);
        });

        it('vérifie la longueur minimale', () => {
            const str = 'ab';
            const minLength = 3;
            const isValid = str.length >= minLength;
            expect(isValid).toBe(false);
        });

        it('vérifie la longueur maximale', () => {
            const str = 'test';
            const maxLength = 10;
            const isValid = str.length <= maxLength;
            expect(isValid).toBe(true);
        });

        it('détecte les caractères spéciaux dangereux', () => {
            const str = '<script>alert("xss")</script>';
            const hasDangerousChars = /<script|javascript:|onerror=/i.test(str);
            expect(hasDangerousChars).toBe(true);
        });

        it('accepte un texte sûr', () => {
            const str = 'Point à sécuriser numéro 1';
            const hasDangerousChars = /<script|javascript:|onerror=/i.test(str);
            expect(hasDangerousChars).toBe(false);
        });
    });

    describe('Formatage des quantités', () => {
        it('formate un singulier', () => {
            const count = 1;
            const formatted = `${count} élément${count > 1 ? 's' : ''}`;
            expect(formatted).toBe('1 élément');
        });

        it('formate un pluriel', () => {
            const count = 5;
            const formatted = `${count} élément${count > 1 ? 's' : ''}`;
            expect(formatted).toBe('5 éléments');
        });

        it('formate zéro au pluriel', () => {
            const count = 0;
            const formatted = `${count} élément${count > 1 ? 's' : ''}`;
            expect(formatted).toBe('0 élément');
        });
    });
});
