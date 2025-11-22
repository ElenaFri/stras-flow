import { simpleMultiWordMatch } from "../utils/searchHelpers";
import { findNearestAddress } from "../utils/reverseGeocoding";

interface SearchHandlersParams {
    searchTerm: string;
    mapInstance: any;
    leafletRef: React.MutableRefObject<any>;
    localDatabase: React.MutableRefObject<any[]>;
    osmFeaturesRef: React.MutableRefObject<any[]>;
    searchMarkersRef: React.MutableRefObject<any[]>;
    setPOIModal: (modal: any) => void;
}

export function createSearchHandlers({
    searchTerm,
    mapInstance,
    leafletRef,
    localDatabase,
    osmFeaturesRef,
    searchMarkersRef,
    setPOIModal
}: SearchHandlersParams) {
    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchTerm.trim() || !mapInstance) return;

        try {
            // Supprimer le marqueur précédent s'il existe
            searchMarkersRef.current.forEach((marker: any) => {
                mapInstance.removeLayer(marker);
            });
            searchMarkersRef.current = [];

            // Recherche simple dans la base de données locale
            const searchTermLower = searchTerm.toLowerCase();
            console.log("=== DÉMARRAGE RECHERCHE SIMPLE MULTI-MOTS ===");
            console.log("Terme recherché:", searchTermLower);
            console.log("Base de données:", localDatabase.current.length, "lieux");

            // Recherche simplifiée : juste sur le nom de rue/lieu
            const candidates = localDatabase.current.map((place: any) => {
                const placeName = place.name || '';
                const nameMatch = simpleMultiWordMatch(searchTermLower, [placeName]);

                return {
                    place: place,
                    score: nameMatch.score,
                    isMatch: nameMatch.match
                };
            }).filter(candidate => candidate.isMatch)
                .sort((a, b) => b.score - a.score);

            console.log("=== RÉSULTATS RECHERCHE ===");
            console.log(`${candidates.length} correspondances trouvées`);

            candidates.slice(0, 10).forEach((candidate, index) => {
                console.log(`${index + 1}. ${candidate.place.name} - Score: ${candidate.score.toFixed(3)}`);
            });

            // Afficher tous les résultats
            if (candidates.length > 0) {
                const L = leafletRef.current;

                // Créer l'icône violette
                const purpleIcon = new L.Icon({
                    iconUrl: `data:image/svg+xml;base64,${btoa(`
                        <svg width="35" height="57" viewBox="0 0 35 57" xmlns="http://www.w3.org/2000/svg">
                            <path d="M17.5 0C7.8 0 0 7.8 0 17.5c0 9.6 17.5 39.5 17.5 39.5s17.5-29.9 17.5-39.5C35 7.8 27.2 0 17.5 0z" fill="#8A33A6"/>
                            <circle cx="17.5" cy="17.5" r="7" fill="white"/>
                        </svg>
                    `)}`,
                    shadowUrl: `data:image/svg+xml;base64,${btoa(`
                        <svg width="50" height="50" viewBox="0 0 50 50" xmlns="http://www.w3.org/2000/svg">
                            <ellipse cx="25" cy="45" rx="15" ry="5" fill="rgba(0,0,0,0.3)"/>
                        </svg>
                    `)}`,
                    iconSize: [35, 57],
                    iconAnchor: [17, 57],
                    popupAnchor: [1, -50],
                    shadowSize: [50, 50]
                });

                // Créer des marqueurs pour les 10 premiers résultats
                candidates.slice(0, 10).forEach((candidate) => {
                    const foundPlace = candidate.place;
                    const lat = foundPlace.lat;
                    const lon = foundPlace.lon;

                    // Créer le contenu de la popup
                    let popupContent = `<strong>${foundPlace.name || 'Lieu inconnu'}</strong>`;
                    
                    if (foundPlace.address) {
                        popupContent += `<br>${foundPlace.address}`;
                    }
                    if (foundPlace.postcode || foundPlace.city) {
                        const location = [foundPlace.postcode, foundPlace.city].filter(Boolean).join(' ');
                        popupContent += `<br>${location}`;
                    }
                    
                    popupContent += `<br><div style="text-align: center; font-size: 24px; cursor: pointer; margin-top: 8px;" title="Ajouter comme point d'intérêt">➕</div>`;

                    const marker = L.marker([lat, lon], { icon: purpleIcon })
                        .addTo(mapInstance)
                        .bindPopup(popupContent);

                    // Ajouter un événement au clic sur le bouton +
                    marker.on('popupopen', () => {
                        const popupElement = marker.getPopup()?.getElement();
                        if (popupElement) {
                            const button = popupElement.querySelector('div[title="Ajouter comme point d\'intérêt"]');
                            if (button) {
                                button.onclick = () => {
                                    const nearestAddress = findNearestAddress(lat, lon, osmFeaturesRef.current);
                                    setPOIModal({
                                        isOpen: true,
                                        coordinates: [lon, lat],
                                        name: foundPlace.name || "",
                                        address: nearestAddress || foundPlace.address || "",
                                        zipCode: foundPlace.postcode || "",
                                        city: foundPlace.city || "",
                                        comment: ""
                                    });
                                    marker.closePopup();
                                };
                            }
                        }
                    });

                    searchMarkersRef.current.push(marker);
                });

                // Centrer la carte sur le premier résultat
                const firstPlace = candidates[0].place;
                const lat = firstPlace.lat;
                const lon = firstPlace.lon;
                mapInstance.setView([lat, lon], 15);

                console.log("1 marqueur ajouté à la carte (meilleur résultat)");
            } else {
                console.log("=== AUCUN RÉSULTAT TROUVÉ ===");
                console.log("Terme recherché:", searchTermLower);

                // Afficher quelques exemples pour aider au debug
                console.log("=== SUGGESTIONS POSSIBLES ===");
                const suggestions = localDatabase.current
                    .filter((place: any) => place.address || place.name)
                    .slice(0, 10)
                    .map((place: any) => ({
                        nom: place.name,
                        adresse: `${place.houseNumber} ${place.address}`.trim(),
                        ville: place.city,
                        type: place.type
                    }));
                console.table(suggestions);

                alert("Aucun résultat trouvé. Essayez avec des mots-clés simples comme 'pharmacie', 'jean rue', ou 'église'.");
            }

        } catch (error) {
            console.error("Erreur lors de la recherche:", error);
            alert("Erreur lors de la recherche");
        }
    };

    const handleClearSearch = () => {
        searchMarkersRef.current.forEach((marker: any) => {
            if (marker && mapInstance) {
                mapInstance.removeLayer(marker);
            }
        });
        searchMarkersRef.current = [];
    };

    return { handleSearch, handleClearSearch };
}
