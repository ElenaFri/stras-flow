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
