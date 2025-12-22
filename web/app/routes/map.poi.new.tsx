import { Form, useNavigate, useSearchParams, useNavigation, redirect, useOutletContext } from "react-router";
import type { Route } from "./+types/map.poi.new";
import { useState, useEffect, useMemo } from "react";
import { findNearestAddress } from "../components/map/utils/reverseGeocoding";
import { API_BASE_URL } from "../components/map/constants";

export async function loader({ request }: Route.LoaderArgs) {
    // Récupérer les données du parent (loader de /map)
    // On n'a pas besoin de refetch, les données sont déjà chargées par le parent
    return null;
}

export async function action({ request }: Route.ActionArgs) {
    const url = new URL(request.url);
    const formData = await request.formData();
    const intent = formData.get("intent");

    if (intent === "create-poi") {
        const eventId = formData.get("eventId");
        const name = formData.get("name");
        const lat = formData.get("lat");
        const lon = formData.get("lon");
        const address = formData.get("address");
        const comment = formData.get("comment");

        if (!name || !lat || !lon) {
            throw new Error("Nom, latitude et longitude sont requis");
        }

        // Validation: eventId doit exister si fourni
        if (eventId && isNaN(Number(eventId))) {
            throw new Error("ID d'événement invalide");
        }

        // Récupérer la géométrie de l'événement si un eventId est fourni
        let geometryId: number | undefined;
        if (eventId) {
            const eventResponse = await fetch(`${API_BASE_URL}/events/${eventId}`);
            if (eventResponse.ok) {
                const event = await eventResponse.json();
                geometryId = event?.geometries?.[0]?.id;
            }
        }

        const response = await fetch(`${API_BASE_URL}/points`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                name,
                eventId: parseInt(eventId as string),
                lat: parseFloat(lat as string),
                lon: parseFloat(lon as string),
                address: address || "",
                comment: comment || "",
                geometryId: geometryId
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Erreur lors de la création du point à sécuriser: ${errorText}`);
        }

        // Rediriger vers /map en préservant les params (sauf lat/lon/mode)
        const params = new URLSearchParams(url.searchParams);
        params.delete("lat");
        params.delete("lon");
        params.delete("mode");
        params.set("poiCreated", "true"); // Flag pour afficher le toast de succès
        return redirect(`/map?${params}`);
    }

    return null;
}

export default function POINewModal() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const navigation = useNavigation();
    
    // Récupérer les données du contexte parent via Outlet
    const { osmFeatures } = useOutletContext<{ osmFeatures: any }>();

    const poiLat = searchParams.get("lat");
    const poiLon = searchParams.get("lon");
    const eventId = searchParams.get("eventId");

    // Calculer l'adresse détectée (état dérivé)
    const detectedAddress = useMemo(() => {
        if (poiLat && poiLon && osmFeatures?.features) {
            const lat = parseFloat(poiLat);
            const lon = parseFloat(poiLon);
            return findNearestAddress(lat, lon, osmFeatures.features);
        }
        return "";
    }, [poiLat, poiLon, osmFeatures]);

    // État local pour les champs du formulaire
    const [name, setName] = useState("");
    const [comment, setComment] = useState("");
    const [manualAddress, setManualAddress] = useState<string | null>(null);

    // Utiliser l'adresse manuelle si définie, sinon l'adresse détectée
    const address = manualAddress !== null ? manualAddress : (detectedAddress || "");

    const handleCancel = () => {
        const params = new URLSearchParams(searchParams);
        params.delete("lat");
        params.delete("lon");
        navigate("/map?" + params.toString());
    };

    if (!poiLat || !poiLon) {
        return null;
    }

    return (
        <div style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 3000
        }}>
            <div style={{
                position: "relative",
                background: "white",
                borderRadius: "8px",
                minWidth: "400px",
                maxWidth: "90%",
                boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)",
                overflow: "hidden"
            }}>
                {/* Barre de titre */}
                <div className="modal-header" style={{
                    background: "#C997EA",
                    padding: "16px 24px",
                    borderBottom: "1px solid #ddd"
                }}>
                    <h2 style={{
                        margin: 0,
                        color: "#2E2E2E",
                        fontSize: "18px",
                        fontWeight: "600"
                    }}>
                        Nouveau point à sécuriser
                    </h2>
                </div>

                {/* Contenu du modal */}
                <div style={{ padding: "24px" }}>
                    <Form method="POST">
                        <input type="hidden" name="intent" value="create-poi" />
                        <input type="hidden" name="lat" value={poiLat} />
                        <input type="hidden" name="lon" value={poiLon} />
                        {eventId && <input type="hidden" name="eventId" value={eventId} />}

                        {/* Champ nom */}
                        <div style={{ marginBottom: "16px" }}>
                            <label style={{
                                display: "block",
                                marginBottom: "8px",
                                fontWeight: "bold",
                                color: "#2E2E2E"
                            }}>
                                Nom du point à sécuriser * :
                            </label>
                            <input
                                type="text"
                                name="name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                                placeholder="Ex: Entrée principale"
                                style={{
                                    width: "100%",
                                    padding: "10px",
                                    border: "1px solid #ddd",
                                    borderRadius: "4px",
                                    fontSize: "14px",
                                    color: "#2E2E2E",
                                    backgroundColor: "white",
                                    boxSizing: "border-box"
                                }}
                            />
                        </div>

                        {/* Champ adresse */}
                        <div style={{ marginBottom: "16px" }}>
                            <label style={{
                                display: "block",
                                marginBottom: "8px",
                                fontWeight: "bold",
                                color: "#2E2E2E"
                            }}>
                                Adresse détectée :
                            </label>
                            <input
                                type="text"
                                name="address"
                                value={address}
                                onChange={(e) => setManualAddress(e.target.value)}
                                placeholder="Adresse automatiquement détectée"
                                style={{
                                    width: "100%",
                                    padding: "10px",
                                    border: "1px solid #ddd",
                                    borderRadius: "4px",
                                    fontSize: "14px",
                                    color: "#2E2E2E",
                                    backgroundColor: detectedAddress ? "#f0f9ff" : "white",
                                    boxSizing: "border-box"
                                }}
                            />
                        </div>

                        {/* Champ commentaire */}
                        <div style={{ marginBottom: "24px" }}>
                            <label style={{
                                display: "block",
                                marginBottom: "8px",
                                fontWeight: "bold",
                                color: "#2E2E2E"
                            }}>
                                Commentaire :
                            </label>
                            <textarea
                                name="comment"
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                placeholder="Ajoutez des détails..."
                                rows={3}
                                style={{
                                    width: "100%",
                                    padding: "10px",
                                    border: "1px solid #ddd",
                                    borderRadius: "4px",
                                    fontSize: "14px",
                                    color: "#2E2E2E",
                                    backgroundColor: "white",
                                    resize: "vertical",
                                    fontFamily: "inherit",
                                    boxSizing: "border-box"
                                }}
                            />
                        </div>

                        {/* Boutons */}
                        <div style={{
                            display: "flex",
                            gap: "12px",
                            justifyContent: "flex-end"
                        }}>
                            <button
                                type="button"
                                onClick={handleCancel}
                                style={{
                                    padding: "10px 20px",
                                    border: "1px solid #ddd",
                                    background: "white",
                                    color: "#2E2E2E",
                                    borderRadius: "4px",
                                    cursor: "pointer",
                                    fontSize: "14px",
                                    fontWeight: "bold"
                                }}
                            >
                                Annuler
                            </button>
                            <button
                                type="submit"
                                disabled={!name.trim() || navigation.state === "submitting"}
                                style={{
                                    padding: "10px 20px",
                                    border: "none",
                                    background: (name.trim() && navigation.state !== "submitting") ? "#8A33A6" : "#ccc",
                                    color: "white",
                                    borderRadius: "4px",
                                    cursor: (name.trim() && navigation.state !== "submitting") ? "pointer" : "not-allowed",
                                    fontSize: "14px",
                                    fontWeight: "bold"
                                }}
                            >
                                {navigation.state === "submitting" ? "Création..." : "Créer"}
                            </button>
                        </div>
                    </Form>
                </div>
            </div>
        </div>
    );
}
