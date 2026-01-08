import { Request, Response } from "express";
import { calculateEquipmentCount } from "../services/equipmentCalculation.service";

export const calculateEquipment = async (req: Request, res: Response) => {
  try {
    const calculation = calculateEquipmentCount(req.body);
    
    return res.status(200).json({
      success: true,
      data: calculation,
    });
  } catch (error: any) {
    console.error("Error calculating equipment:", error);
    return res.status(400).json({
      success: false,
      error: error.message || "Could not calculate equipment count",
    });
  }
};
