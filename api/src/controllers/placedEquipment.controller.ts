import { Request, Response } from "express";
import {
  getAllEquip,
  createEquip,
  updateEquip,
  removeEquip,
} from "../services/placedEquipment.service";
import { generateEquipmentGeometry } from "../services/geometryGeneration.service";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const getEquipements = async (req: Request, res: Response) => {
  const equips = await getAllEquip();
  
  // Générer automatiquement les géométries manquantes
  let hasUpdates = false;
  for (const equip of equips) {
    if (
      equip.elementLength &&
      equip.elements &&
      (!equip.geometry || Object.keys(equip.geometry).length === 0)
    ) {
      const geometry = generateEquipmentGeometry(
        equip.lon,
        equip.lat,
        equip.elements,
        equip.elementLength
      );

      await prisma.placedEquipment.update({
        where: { id: equip.id },
        data: { geometry },
      });

      equip.geometry = geometry;
      hasUpdates = true;
    }
  }

  return res.json(equips);
};

export const createEquipement = async (req: Request, res: Response) => {
  try {
    const equip = await createEquip(req.body);
    return res.status(201).json(equip);
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to create equipment",
    });
  }
};

export const updateEquipement = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid equipment ID" });
    }

    const equip = await updateEquip(id, req.body);
    return res.json(equip);
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to update equipment",
    });
  }
};

export const deleteEquipement = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid equipment ID" });
    }

    await removeEquip(id);
    return res.json({ message: "Equipment deleted" });
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to delete equipment",
    });
  }
};

/**
 * Génère automatiquement les géométries manquantes pour tous les équipements
 */
export const generateMissingGeometries = async (req: Request, res: Response) => {
  try {
    // Récupérer tous les équipements sans géométrie mais avec elementLength
    const equipments = await prisma.placedEquipment.findMany({
      where: {
        AND: [
          { elementLength: { not: null } },
          { OR: [{ geometry: null }, { geometry: {} as any }] },
        ],
      },
    });

    let updatedCount = 0;

    for (const equipment of equipments) {
      if (equipment.elementLength && equipment.elements) {
        const geometry = generateEquipmentGeometry(
          equipment.lon,
          equipment.lat,
          equipment.elements,
          equipment.elementLength
        );

        await prisma.placedEquipment.update({
          where: { id: equipment.id },
          data: { geometry },
        });

        updatedCount++;
      }
    }

    return res.json({
      success: true,
      message: `Généré ${updatedCount} géométrie(s) pour les équipements`,
      updatedCount,
    });
  } catch (err) {
    console.error("Error generating geometries:", err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : "Failed to generate geometries",
    });
  }
};
