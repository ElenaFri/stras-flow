import { useState } from "react";
import { Geometry, MarkerType, Project } from "../types";
import { useMarkers } from "./useMarkers";

export type UseProjectReturn = {
    project: Project | undefined;
    setProject: React.Dispatch<React.SetStateAction<Project | undefined>>;
    markersProject: MarkerType[];
    geometries: Geometry[];
    setGeometries: React.Dispatch<React.SetStateAction<Geometry[]>>
}

export function useProject(): UseProjectReturn
{
    const [project, setProject] = useState<Project>();
    const [geometries, setGeometries] = useState<Geometry[]>();
    const {setMarkers} = useMarkers();

    const points = geometries.flatMap((geometry) => geometry.points);
    const markersProject = points.map((point) => (
    { coordinate: {latitude: point.lat, longitude: point.lon}, title: point.name, description: point.comment, id: point.id, imageUri: point.photos[0]}));
    setMarkers(markersProject);
    return {
        project, 
        setProject, 
        markersProject, 
        geometries,
        setGeometries
    };
}