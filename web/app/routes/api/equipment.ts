import type { ActionFunction } from "react-router";

const API_BASE_URL = process.env.API_URL || "http://localhost:4000/api";

export const action: ActionFunction = async ({ request }) => {
    if (request.method === "POST") {
        try {
            const equipment = await request.json();

            // Envoyer les données au backend
            const response = await fetch(`${API_BASE_URL}/equipments`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    typeId: equipment.typeId,
                    typeName: equipment.typeName,
                    elements: equipment.elements,
                    elementLength: equipment.elementLength || null,
                    lat: equipment.lat,
                    lon: equipment.lon,
                    poiId: equipment.poiId || null,
                }),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || "Failed to save equipment");
            }

            const savedEquipment = await response.json();
            console.log("Équipement sauvegardé dans la base de données:", savedEquipment);

            return Response.json({ success: true, data: savedEquipment });
        } catch (error) {
            console.error("Erreur lors de la sauvegarde:", error);
            return Response.json(
                {
                    success: false,
                    error: error instanceof Error ? error.message : "Erreur de sauvegarde"
                },
                { status: 500 }
            );
        }
    }

    if (request.method === "GET") {
        try {
            // Récupérer tous les équipements depuis le backend
            const response = await fetch(`${API_BASE_URL}/equipments`);

            if (!response.ok) {
                throw new Error("Failed to fetch equipments");
            }

            const equipments = await response.json();
            return Response.json({ success: true, data: equipments });
        } catch (error) {
            console.error("Erreur lors de la récupération:", error);
            return Response.json(
                {
                    success: false,
                    error: error instanceof Error ? error.message : "Erreur de récupération"
                },
                { status: 500 }
            );
        }
    }

    return Response.json({ error: "Méthode non supportée" }, { status: 405 });
};
