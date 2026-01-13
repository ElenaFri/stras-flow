// src/hooks/useProject.ts
import { useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Geometry, Project } from "../types";

const PROJECT_STORAGE_KEY = "@stras_flow_project";

export type UseProjectReturn = {
  project: Project | null;
  setProject: React.Dispatch<React.SetStateAction<Project | null>>;
  geometries: Geometry[];
  setGeometries: React.Dispatch<React.SetStateAction<Geometry[]>>;
  selectedGeometry: Geometry | null;
  setSelectedGeometry: React.Dispatch<React.SetStateAction<Geometry | null>>;
};

export function useProject(): UseProjectReturn {
  const [project, setProject] = useState<Project | null>(null);
  const [geometries, setGeometries] = useState<Geometry[]>([]);
  const [selectedGeometry, setSelectedGeometry] = useState<Geometry | null>(null);

  // Charger le projet sauvegardé au démarrage
  useEffect(() => {
    loadProject();
  }, []);

  // Synchroniser les géométries avec le projet
  useEffect(() => {
    if (project && project.geometries) {
      setGeometries(project.geometries);
    } else if (!project) {
      setGeometries([]);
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

  const saveProject = async (proj: Project) => {
    try {
      await AsyncStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(proj));
    } catch (error) {
      console.error("Erreur sauvegarde projet:", error);
    }
  };

  return {
    project,
    setProject,
    geometries,
    setGeometries,
    selectedGeometry,
    setSelectedGeometry,
  };
}
