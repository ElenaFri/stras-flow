// src/hooks/useProject.ts
import { useState } from "react";
import { Geometry, Project } from "../types";

export type UseProjectReturn = {
  project: Project | null;
  setProject: React.Dispatch<React.SetStateAction<Project | null>>;
  geometries: Geometry[];
  setGeometries: React.Dispatch<React.SetStateAction<Geometry[]>>;
};

export function useProject(): UseProjectReturn {
  // projet : null au début, jamais undefined
  const [project, setProject] = useState<Project | null>(null);

  // géométries : tableau vide par défaut, jamais undefined
  const [geometries, setGeometries] = useState<Geometry[]>([]);

  return {
    project,
    setProject,
    geometries,
    setGeometries,
  };
}
