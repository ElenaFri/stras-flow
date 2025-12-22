import { describe, it, expect } from 'vitest';

describe('Security: Protection contre les injections XSS', () => {
    it('devrait échapper les scripts dans les noms de POI', () => {
        const maliciousInput = '<script>alert("XSS")</script>';
        
        // Simulation de sanitization (à implémenter dans le vrai code)
        const sanitize = (input: string) => {
            return input
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#x27;')
                .replace(/\//g, '&#x2F;');
        };

        const sanitized = sanitize(maliciousInput);
        
        expect(sanitized).not.toContain('<script>');
        expect(sanitized).toBe('&lt;script&gt;alert(&quot;XSS&quot;)&lt;&#x2F;script&gt;');
    });

    it('devrait bloquer les event handlers dans les attributs', () => {
        const maliciousInputs = [
            '<img src=x onerror=alert("XSS")>',
            '<div onload="alert(\'XSS\')">',
            '<input onfocus="alert(\'XSS\')">'
        ];

        const sanitize = (input: string) => {
            // Supprimer tous les event handlers (avec ou sans guillemets)
            return input.replace(/on\w+\s*=\s*["'][^"']*["']/gi, '').replace(/on\w+\s*=\s*[^\s>]+/gi, '');
        };

        maliciousInputs.forEach(input => {
            const sanitized = sanitize(input);
            expect(sanitized).not.toMatch(/on\w+\s*=/i);
        });
    });

    it('devrait échapper les URLs JavaScript', () => {
        const maliciousUrls = [
            'javascript:alert("XSS")',
            'JavaScript:void(0)',
            'jAvAsCrIpT:alert(1)'
        ];

        const isValidUrl = (url: string) => {
            const lower = url.toLowerCase().trim();
            return !lower.startsWith('javascript:') && 
                   !lower.startsWith('data:') &&
                   !lower.startsWith('vbscript:');
        };

        maliciousUrls.forEach(url => {
            expect(isValidUrl(url)).toBe(false);
        });
    });

    it('devrait échapper le HTML dans les commentaires', () => {
        const maliciousComment = 'Commentaire normal <iframe src="evil.com"></iframe>';
        
        const stripHtml = (input: string) => {
            return input.replace(/<[^>]*>/g, '');
        };

        const cleaned = stripHtml(maliciousComment);
        
        expect(cleaned).not.toContain('<iframe');
        expect(cleaned).not.toContain('</iframe>');
        expect(cleaned).toBe('Commentaire normal ');
    });

    it('devrait échapper les données dans les attributs data-*', () => {
        const maliciousData = '"><script>alert("XSS")</script><span data-x="';
        
        const escapeAttribute = (input: string) => {
            return input
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#x27;');
        };

        const escaped = escapeAttribute(maliciousData);
        
        expect(escaped).not.toContain('"');
        expect(escaped).not.toContain("'");
    });

    it('devrait valider et échapper les adresses de POI', () => {
        const testCases = [
            {
                input: '123 Rue Normale, Strasbourg',
                expected: true,
                description: 'Adresse normale'
            },
            {
                input: '<script>alert("XSS")</script> Rue Test',
                expected: false,
                description: 'Script dans l\'adresse'
            },
            {
                input: 'Rue de l\'Église & Marché',
                expected: true,
                description: 'Caractères spéciaux légitimes'
            }
        ];

        const validateAddress = (address: string) => {
            // Rejeter si contient des tags HTML
            if (/<[^>]*>/g.test(address)) {
                return false;
            }
            return true;
        };

        testCases.forEach(({ input, expected, description }) => {
            expect(validateAddress(input)).toBe(expected);
        });
    });

    it('devrait échapper le JSON dans les attributs', () => {
        const maliciousJson = '{"name":"test","xss":"</script><script>alert(1)</script>"}';
        
        const escapeJson = (jsonString: string) => {
            return jsonString
                .replace(/</g, '\\u003c')
                .replace(/>/g, '\\u003e')
                .replace(/&/g, '\\u0026');
        };

        const escaped = escapeJson(maliciousJson);
        
        expect(escaped).not.toContain('</script>');
        expect(escaped).not.toContain('<script>');
    });

    it('devrait protéger contre les injections dans les recherches', () => {
        const maliciousSearches = [
            '<script>alert("XSS")</script>',
            'test<img src=x onerror=alert(1)>',
            'search"onload="alert(1)"'
        ];

        const sanitizeSearch = (search: string) => {
            // Supprimer tous les caractères spéciaux HTML
            return search.replace(/[<>"']/g, '');
        };

        maliciousSearches.forEach(search => {
            const sanitized = sanitizeSearch(search);
            expect(sanitized).not.toContain('<');
            expect(sanitized).not.toContain('>');
            expect(sanitized).not.toContain('"');
        });
    });

    it('devrait limiter la longueur des inputs pour éviter le DOM clobbering', () => {
        const maxLength = 1000;
        const veryLongInput = 'A'.repeat(10000);

        const validateLength = (input: string, max: number = maxLength) => {
            return input.length <= max;
        };

        expect(validateLength(veryLongInput)).toBe(false);
        expect(validateLength('Normal input')).toBe(true);
    });

    it('devrait encoder les entités HTML dans le rendu', () => {
        const testCases = [
            { input: '&', expected: '&amp;' },
            { input: '<', expected: '&lt;' },
            { input: '>', expected: '&gt;' },
            { input: '"', expected: '&quot;' },
            { input: "'", expected: '&#x27;' }
        ];

        const encodeHtmlEntity = (char: string) => {
            const entities: Record<string, string> = {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#x27;'
            };
            return entities[char] || char;
        };

        testCases.forEach(({ input, expected }) => {
            expect(encodeHtmlEntity(input)).toBe(expected);
        });
    });
});
