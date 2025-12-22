import { describe, it, expect } from 'vitest';

describe('Security: Validation stricte des inputs', () => {
    describe('Validation des coordonnées GPS', () => {
        it('devrait valider les latitudes (-90 à 90)', () => {
            const validateLatitude = (lat: number) => {
                return lat >= -90 && lat <= 90 && !isNaN(lat);
            };

            expect(validateLatitude(48.5734)).toBe(true);
            expect(validateLatitude(0)).toBe(true);
            expect(validateLatitude(-90)).toBe(true);
            expect(validateLatitude(90)).toBe(true);
            expect(validateLatitude(91)).toBe(false);
            expect(validateLatitude(-91)).toBe(false);
            expect(validateLatitude(NaN)).toBe(false);
        });

        it('devrait valider les longitudes (-180 à 180)', () => {
            const validateLongitude = (lon: number) => {
                return lon >= -180 && lon <= 180 && !isNaN(lon);
            };

            expect(validateLongitude(7.7521)).toBe(true);
            expect(validateLongitude(0)).toBe(true);
            expect(validateLongitude(-180)).toBe(true);
            expect(validateLongitude(180)).toBe(true);
            expect(validateLongitude(181)).toBe(false);
            expect(validateLongitude(-181)).toBe(false);
            expect(validateLongitude(NaN)).toBe(false);
        });

        it('devrait rejeter les coordonnées non numériques', () => {
            const validateCoordinate = (value: any, min: number, max: number) => {
                const num = parseFloat(value);
                return !isNaN(num) && num >= min && num <= max;
            };

            expect(validateCoordinate('48.5734', -90, 90)).toBe(true);
            expect(validateCoordinate('invalid', -90, 90)).toBe(false);
            expect(validateCoordinate(null, -90, 90)).toBe(false);
            expect(validateCoordinate(undefined, -90, 90)).toBe(false);
        });
    });

    describe('Validation des noms et descriptions', () => {
        it('devrait limiter la longueur des noms', () => {
            const maxNameLength = 100;

            const validateName = (name: string) => {
                return name.length > 0 && name.length <= maxNameLength;
            };

            expect(validateName('Marathon de Strasbourg')).toBe(true);
            expect(validateName('')).toBe(false);
            expect(validateName('A'.repeat(100))).toBe(true);
            expect(validateName('A'.repeat(101))).toBe(false);
        });

        it('devrait rejeter les noms avec caractères interdits', () => {
            const validateNameChars = (name: string) => {
                // Autoriser lettres, chiffres, espaces, apostrophes, tirets
                const allowedPattern = /^[a-zA-Z0-9\sàâäéèêëïîôùûüÿçÀÂÄÉÈÊËÏÎÔÙÛÜŸÇ'\-]+$/;
                return allowedPattern.test(name);
            };

            expect(validateNameChars('Marathon de Strasbourg')).toBe(true);
            expect(validateNameChars('Événement été 2025')).toBe(true);
            expect(validateNameChars("L'Église")).toBe(true);
            expect(validateNameChars('Test<script>')).toBe(false);
            expect(validateNameChars('Test@#$%')).toBe(false);
        });

        it('devrait limiter la longueur des descriptions', () => {
            const maxDescLength = 2000;

            const validateDescription = (desc: string) => {
                return desc.length <= maxDescLength;
            };

            expect(validateDescription('Description normale')).toBe(true);
            expect(validateDescription('')).toBe(true);
            expect(validateDescription('A'.repeat(2000))).toBe(true);
            expect(validateDescription('A'.repeat(2001))).toBe(false);
        });
    });

    describe('Validation des dates', () => {
        it('devrait valider le format ISO 8601', () => {
            const validateIsoDate = (dateString: string) => {
                const isoPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/;
                if (!isoPattern.test(dateString)) return false;
                
                const date = new Date(dateString);
                return !isNaN(date.getTime());
            };

            expect(validateIsoDate('2025-06-15T08:00:00Z')).toBe(true);
            expect(validateIsoDate('2025-06-15T08:00:00')).toBe(true);
            expect(validateIsoDate('2025-06-15T08:00:00.000Z')).toBe(true);
            expect(validateIsoDate('2025-06-15')).toBe(false);
            expect(validateIsoDate('invalid-date')).toBe(false);
        });

        it('devrait vérifier que la date de fin est après la date de début', () => {
            const validateDateRange = (startDate: string, endDate: string) => {
                const start = new Date(startDate);
                const end = new Date(endDate);
                
                return !isNaN(start.getTime()) && 
                       !isNaN(end.getTime()) && 
                       end > start;
            };

            expect(validateDateRange('2025-06-15T08:00:00Z', '2025-06-15T14:00:00Z')).toBe(true);
            expect(validateDateRange('2025-06-15T14:00:00Z', '2025-06-15T08:00:00Z')).toBe(false);
            expect(validateDateRange('2025-06-15T08:00:00Z', '2025-06-15T08:00:00Z')).toBe(false);
        });

        it('devrait rejeter les dates dans le passé pour les nouveaux événements', () => {
            const validateFutureDate = (dateString: string) => {
                const date = new Date(dateString);
                const now = new Date();
                
                return !isNaN(date.getTime()) && date > now;
            };

            const futureDate = new Date(Date.now() + 86400000).toISOString(); // +1 jour
            const pastDate = new Date(Date.now() - 86400000).toISOString(); // -1 jour

            expect(validateFutureDate(futureDate)).toBe(true);
            expect(validateFutureDate(pastDate)).toBe(false);
        });
    });

    describe('Validation des quantités et tailles', () => {
        it('devrait valider les quantités positives', () => {
            const validateQuantity = (quantity: number) => {
                return Number.isInteger(quantity) && quantity > 0 && quantity <= 10000;
            };

            expect(validateQuantity(1)).toBe(true);
            expect(validateQuantity(100)).toBe(true);
            expect(validateQuantity(0)).toBe(false);
            expect(validateQuantity(-5)).toBe(false);
            expect(validateQuantity(10001)).toBe(false);
            expect(validateQuantity(1.5)).toBe(false);
        });

        it('devrait valider le format des tailles d\'équipement', () => {
            const validateSize = (size: string) => {
                // Format: nombre + unité optionnelle (m, cm, etc.)
                const sizePattern = /^\d+(\.\d+)?\s*(m|cm|mm)?$/;
                return sizePattern.test(size);
            };

            expect(validateSize('2m')).toBe(true);
            expect(validateSize('150cm')).toBe(true);
            expect(validateSize('2.5m')).toBe(true);
            expect(validateSize('5')).toBe(true);
            expect(validateSize('invalid')).toBe(false);
            expect(validateSize('-2m')).toBe(false);
        });
    });

    describe('Validation des IDs', () => {
        it('devrait valider les IDs numériques', () => {
            const validateNumericId = (id: any) => {
                const num = parseInt(id, 10);
                return !isNaN(num) && num > 0;
            };

            expect(validateNumericId('123')).toBe(true);
            expect(validateNumericId(456)).toBe(true);
            expect(validateNumericId('0')).toBe(false);
            expect(validateNumericId('-1')).toBe(false);
            expect(validateNumericId('abc')).toBe(false);
        });

        it('devrait valider les UUIDs', () => {
            const validateUuid = (id: string) => {
                const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
                return uuidPattern.test(id);
            };

            expect(validateUuid('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
            expect(validateUuid('invalid-uuid')).toBe(false);
            expect(validateUuid('123456')).toBe(false);
        });
    });

    describe('Validation des adresses', () => {
        it('devrait accepter les adresses valides', () => {
            const validateAddress = (address: string) => {
                return address.length > 0 && 
                       address.length <= 200 && 
                       !/<[^>]*>/g.test(address);
            };

            expect(validateAddress('123 Rue de la Paix, Strasbourg')).toBe(true);
            expect(validateAddress('Place Kléber')).toBe(true);
            expect(validateAddress("Rue de l'Église & Marché")).toBe(true);
            expect(validateAddress('')).toBe(false);
            expect(validateAddress('<script>alert(1)</script>')).toBe(false);
        });
    });

    describe('Validation des types d\'équipement', () => {
        it('devrait vérifier que l\'ID de type existe', () => {
            const validTypes = [1, 2, 3, 4, 5];

            const validateEquipmentType = (typeId: number) => {
                return validTypes.includes(typeId);
            };

            expect(validateEquipmentType(1)).toBe(true);
            expect(validateEquipmentType(5)).toBe(true);
            expect(validateEquipmentType(99)).toBe(false);
            expect(validateEquipmentType(0)).toBe(false);
        });
    });

    describe('Validation des géométries GeoJSON', () => {
        it('devrait valider un Point GeoJSON', () => {
            const validateGeoJsonPoint = (geometry: any) => {
                return geometry.type === 'Point' &&
                       Array.isArray(geometry.coordinates) &&
                       geometry.coordinates.length === 2 &&
                       !isNaN(geometry.coordinates[0]) &&
                       !isNaN(geometry.coordinates[1]);
            };

            expect(validateGeoJsonPoint({
                type: 'Point',
                coordinates: [7.7521, 48.5734]
            })).toBe(true);

            expect(validateGeoJsonPoint({
                type: 'Point',
                coordinates: [7.7521]
            })).toBe(false);

            expect(validateGeoJsonPoint({
                type: 'Polygon',
                coordinates: [7.7521, 48.5734]
            })).toBe(false);
        });

        it('devrait valider un Polygon GeoJSON', () => {
            const validateGeoJsonPolygon = (geometry: any) => {
                if (geometry.type !== 'Polygon') return false;
                if (!Array.isArray(geometry.coordinates)) return false;
                if (geometry.coordinates.length === 0) return false;
                
                // Vérifier que chaque anneau est un tableau de coordonnées
                return geometry.coordinates.every((ring: any) => 
                    Array.isArray(ring) && ring.length >= 4
                );
            };

            expect(validateGeoJsonPolygon({
                type: 'Polygon',
                coordinates: [[
                    [7.7521, 48.5734],
                    [7.7621, 48.5734],
                    [7.7621, 48.5834],
                    [7.7521, 48.5734]
                ]]
            })).toBe(true);

            expect(validateGeoJsonPolygon({
                type: 'Polygon',
                coordinates: [[
                    [7.7521, 48.5734],
                    [7.7621, 48.5734]
                ]]
            })).toBe(false);
        });
    });

    describe('Sanitization des inputs', () => {
        it('devrait nettoyer les espaces en début et fin', () => {
            const trim = (input: string) => input.trim();

            expect(trim('  Marathon  ')).toBe('Marathon');
            expect(trim('\n\tMarathon\n\t')).toBe('Marathon');
        });

        it('devrait normaliser les espaces multiples', () => {
            const normalizeSpaces = (input: string) => {
                return input.replace(/\s+/g, ' ').trim();
            };

            expect(normalizeSpaces('Marathon    de    Strasbourg')).toBe('Marathon de Strasbourg');
            expect(normalizeSpaces('Marathon\n\tde\tStrasbourg')).toBe('Marathon de Strasbourg');
        });

        it('devrait limiter le nombre de lignes dans les descriptions', () => {
            const limitLines = (text: string, maxLines: number = 20) => {
                const lines = text.split('\n');
                return lines.slice(0, maxLines).join('\n');
            };

            const manyLines = Array(30).fill('Line').join('\n');
            const limited = limitLines(manyLines, 20);
            
            expect(limited.split('\n')).toHaveLength(20);
        });
    });
});
