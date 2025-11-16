import type { ActionFunction } from "react-router";
import { writeFile, readFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import { join } from "path";

export const action: ActionFunction = async ({ request }) => {
    if (request.method === "POST") {
        try {
            const equipment = await request.json();

            // Créer le dossier outputs s'il n'existe pas
            const outputsDir = join(process.cwd(), "../outputs");
            if (!existsSync(outputsDir)) {
                await mkdir(outputsDir, { recursive: true });
            }

            // Chemin du fichier JSON
            const filePath = join(outputsDir, "equipments.json");

            // Lire les équipements existants ou créer un tableau vide
            let existingEquipments = [];
            try {
                if (existsSync(filePath)) {
                    const fileContent = await readFile(filePath, "utf-8");
                    existingEquipments = JSON.parse(fileContent);
                }
            } catch (error) {
                console.log("Création d'un nouveau fichier d'équipements");
                existingEquipments = [];
            }

            // Ajouter le nouvel équipement
            existingEquipments.push(equipment);

            // Sauvegarder dans le fichier
            await writeFile(filePath, JSON.stringify(existingEquipments, null, 2));

            console.log("Équipement sauvegardé:", equipment.name);

            return Response.json({ success: true, message: "Équipement sauvegardé" });
        } catch (error) {
            console.error("Erreur lors de la sauvegarde:", error);
            return Response.json({ success: false, error: "Erreur de sauvegarde" }, { status: 500 });
        }
    }

    return Response.json({ error: "Méthode non supportée" }, { status: 405 });
};