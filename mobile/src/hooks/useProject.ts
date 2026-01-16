// src/hooks/useProject.ts
import { useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Geometry, Event, PlacedEquipment } from "../types";
import * as Location from "expo-location";

const PROJECT_STORAGE_KEY = "@stras_flow_project";

export type UseProjectReturn = {
  location: any;
  project: Event | null;
  setProject: React.Dispatch<React.SetStateAction<Event | null>>;
  geometries: Geometry[];
  setGeometries: React.Dispatch<React.SetStateAction<Geometry[]>>;
  selectedGeometry: Geometry | null;
  setSelectedGeometry: React.Dispatch<React.SetStateAction<Geometry | null>>;
  equipments: PlacedEquipment[];
  setEquipments: React.Dispatch<React.SetStateAction<PlacedEquipment[]>>;
  updateEquipmentAction: (equipmentId: number, actionType: "INSTALL" | "REMOVE") => void; // ← Ajout actionId
};

export function useProject(): UseProjectReturn {
  const [project, setProject] = useState<Event | null>(null);
  const [geometries, setGeometries] = useState<Geometry[]>([]);
  const [selectedGeometry, setSelectedGeometry] = useState<Geometry | null>(null);
  const [equipments, setEquipments] = useState<PlacedEquipment[]>([]);
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);

  // Charger le projet sauvegardé au démarrage
  useEffect(() => {
    loadProject();
  }, []);

    useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        console.warn("Permission localisation refusée !");
        return;
      }

      const loc = await Location.getCurrentPositionAsync({});
      setLocation({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });
    })();
  }, []);


  // Synchroniser les géométries et équipements avec le projet
  useEffect(() => {
    if (project && project.geometries) {
      setGeometries(project.geometries);
    } else if (!project) {
      setGeometries([]);
    }

    if (project && project.teams) {
      const allEquipments: PlacedEquipment[] = [];
      project.teams.forEach(team => {
        team.plannings?.forEach(planning => {
          planning.actions?.forEach(action => {
            if (action.equipment && !allEquipments.find(eq => eq.id === action.equipment.id)) {
              allEquipments.push(action.equipment);
            }
          });
        });
      });
      setEquipments(allEquipments);
    } else if (!project) {
      setEquipments([]);
    }
  }, [project]);

  // Sauvegarder automatiquement quand le projet change
  useEffect(() => {
    if (project) {
      saveProject(project);
    }
  }, [project]);

  const loadProject = async () => {
    try {
      const stored = await AsyncStorage.getItem(PROJECT_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Reconvertir les dates string en objets Date
        if (parsed.date) parsed.date = new Date(parsed.date);
        if (parsed.startDate) parsed.startDate = new Date(parsed.startDate);
        if (parsed.endDate) parsed.endDate = new Date(parsed.endDate);
        setProject(parsed);
      }
    } catch (error) {
      console.error("Erreur chargement projet:", error);
    }
  };

  const saveProject = async (proj: Event) => {
    try {
      await AsyncStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(proj));
    } catch (error) {
      console.error("Erreur sauvegarde projet:", error);
    }
  };

  /**
   * Met à jour la date d'installation ou de dépose d'un équipement
   */
  const updateEquipmentAction = (equipmentId: number, actionType: "INSTALL" | "REMOVE") => {
    if (!project) return;

    const now = new Date();
    const updatedProject = JSON.parse(JSON.stringify(project)); // Deep clone

    updatedProject.teams?.forEach((team: any) => {
      team.plannings?.forEach((planning: any) => {
        planning.actions?.forEach((action: any) => {
          if (action.equipment?.id === equipmentId) {
            if (actionType === "INSTALL") {
              action.equipment.installAt = now;
            } else if (actionType === "REMOVE") {
              action.equipment.removeAt = now;
            }
          }
        });
      });
    });

    setProject(updatedProject);
  };

  return {
    location,
    project,
    setProject,
    geometries,
    setGeometries,
    selectedGeometry,
    setSelectedGeometry,
    equipments,
    setEquipments,
    updateEquipmentAction,
  };
}
