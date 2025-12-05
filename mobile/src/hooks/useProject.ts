import { useState } from "react";
import { Geometry, Project } from "../types";

export type UseProjectReturn = {
  project: Project | null;
  setProject: React.Dispatch<React.SetStateAction<Project | null>>;
  geometries: Geometry[];
  setGeometries: React.Dispatch<React.SetStateAction<Geometry[]>>;
};

export function useProject(): UseProjectReturn {
  // IMPORTANT : jamais undefined !
  const [project, setProject] = useState<Project | null>(null);

  // IMPORTANT : un tableau vide au départ
  const [geometries, setGeometries] = useState<Geometry[]>([]);

  return {
    project,
    setProject,
    geometries,
    setGeometries,
  };
}
