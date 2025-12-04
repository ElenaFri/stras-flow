import { useState } from "react";
import { Geometry, MarkerType, Project } from "../types";
import { useMarkers } from "./useMarkers";

export type UseProjectReturn = {
    project: Project | undefined;
    setProject: React.Dispatch<React.SetStateAction<Project | undefined>>;
    geometries: Geometry[];
    setGeometries: React.Dispatch<React.SetStateAction<Geometry[]>>
}

export function useProject(): UseProjectReturn
{
    const [project, setProject] = useState<Project>(null);
    const [geometries, setGeometries] = useState<Geometry[]>();

    return {
        project, 
        setProject, 
         
        geometries,
        setGeometries
    };
}