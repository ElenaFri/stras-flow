// Fonction de recherche simple multi-mots
export function simpleMultiWordMatch(query: string, textFields: string[]): { match: boolean; score: number } {
    if (!query) return { match: false, score: 0 };

    const queryTerms = query.toLowerCase().split(/\s+/).filter(term => term.length > 1);
    if (queryTerms.length === 0) return { match: false, score: 0 };

    // Joindre tous les champs de texte
    const fullText = textFields.join(' ').toLowerCase();

    // Vérifier que tous les termes sont présents
    let matchedTerms = 0;
    for (const term of queryTerms) {
        if (fullText.includes(term)) {
            matchedTerms++;
        }
    }

    // Score simple : pourcentage de termes trouvés
    const score = matchedTerms / queryTerms.length;

    // Bonus pour correspondance exacte complète
    if (fullText.includes(query.toLowerCase())) {
        return { match: true, score: 1.0 };
    }

    // Un terme doit correspondre pour considérer que c'est un match
    return {
        match: matchedTerms > 0,
        score: score
    };
}

interface OSMFeature {
    geometry: {
        type: string;
        coordinates: any;
    };
    properties: {
        [key: string]: any; // Tous les tags OSM
        name?: string;
        'addr:street'?: string;
        'addr:housenumber'?: string;
        'contact:housenumber'?: string;
        'contact:street'?: string;
    };
}

export interface SearchResult {
    lat: number;
    lon: number;
    name: string;
    address?: string;
}

/**
 * Extrait les coordonnées d'une feature OSM selon son type de géométrie
 */
export function extractCoordinates(feature: OSMFeature): [number, number] {
    const { geometry } = feature;
    
    if (geometry.type === 'Point') {
        const [lon, lat] = geometry.coordinates;
        return [lat, lon];
    }
    
    if (geometry.type === 'Polygon') {
        // Polygon: coordinates[0] = premier ring, [0][0] = premier point du ring
        const [lon, lat] = geometry.coordinates[0][0];
        return [lat, lon];
    }
    
    if (geometry.type === 'LineString') {
        // LineString: coordinates[0] = premier point
        const [lon, lat] = geometry.coordinates[0];
        return [lat, lon];
    }
    
    // Fallback pour autres types
    const coords = Array.isArray(geometry.coordinates[0]) 
        ? geometry.coordinates[0] 
        : geometry.coordinates;
    const [lon, lat] = Array.isArray(coords[0]) ? coords[0] : coords;
    return [lat, lon];
}

/**
 * Recherche des features OSM par terme de recherche
 * Gère la recherche par adresse complète (numéro + rue) ou par nom/rue uniquement
 */
export function searchOSMFeatures(searchTerm: string, osmFeatures: any): OSMFeature[] {
    const search = searchTerm.toLowerCase().trim();
    
    // Extraire le numéro de voie et le nom de rue de la recherche
    const searchMatch = search.match(/^(\d+[\w-]*)\s+(.+)$/);
    const searchNumber = searchMatch ? searchMatch[1] : null;
    const searchStreet = searchMatch ? searchMatch[2] : search;
    
    let results = osmFeatures.features.filter((f: OSMFeature) => {
        const props = f.properties || {};
        
        const name = (props.name || '').toLowerCase();
        const addrStreet = (props['addr:street'] || '').toLowerCase();
        const addrNumber = (props['addr:housenumber'] || '').toLowerCase();
        const contactStreet = (props['contact:street'] || '').toLowerCase();
        const contactNumber = (props['contact:housenumber'] || '').toLowerCase();
        
        // Recherche avec numéro de maison (ex: "10 rue verdun")
        if (searchNumber) {
            const hasNumber = addrNumber.startsWith(searchNumber) || contactNumber.startsWith(searchNumber);
            const hasStreet = name.includes(searchStreet) || addrStreet.includes(searchStreet) || contactStreet.includes(searchStreet);
            return hasNumber && hasStreet;
        }
        
        // Recherche générale (nom ou rue)
        return name.includes(search) || addrStreet.includes(search) || contactStreet.includes(search);
    });
    
    // Si aucun résultat avec numéro, chercher juste la rue
    if (results.length === 0 && searchNumber) {
        results = osmFeatures.features.filter((f: OSMFeature) => {
            const props = f.properties || {};
            const name = (props.name || '').toLowerCase();
            const addrStreet = (props['addr:street'] || '').toLowerCase();
            const contactStreet = (props['contact:street'] || '').toLowerCase();
            return name.includes(searchStreet) || addrStreet.includes(searchStreet) || contactStreet.includes(searchStreet);
        });
    }
    
    return results;
}

/**
 * Formate les résultats de recherche pour l'affichage
 */
export function formatSearchResults(features: OSMFeature[]): SearchResult[] {
    return features.map((r) => {
        const housenumber = r.properties?.['addr:housenumber'] || '';
        const street = r.properties?.['addr:street'] || '';
        const name = r.properties?.name || '';
        
        // Construire l'adresse complète si disponible
        let displayName = name;
        if (housenumber && street) {
            displayName = `${housenumber} ${street}`;
            if (name && name !== street) {
                displayName = `${name} (${housenumber} ${street})`;
            }
        } else if (street && !name) {
            displayName = street;
        }
        
        const [lat, lon] = extractCoordinates(r);
        
        return {
            lat,
            lon,
            name: displayName || 'Résultat',
            address: housenumber && street ? `${housenumber} ${street}` : street
        };
    });
}
