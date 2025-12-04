import { useState } from "react";
import { PointOfInterest, Project } from "../types";
import {  useMarkers } from "./useMarkers";

export function useProject()
{
    const [project, setProject] = useState<Project>();
    const {setMarkers} = useMarkers();
    const [points, setPoints] = useState<PointOfInterest>();

    const geometries = project.geometries;
    const pointsOfInterest = geometries.flatMap((geometry) => geometry.points);
    const markersProject = pointsOfInterest.map((point) => (
    { coordinate: {latitude: point.lat, longitude: point.lon}, title: point.name, description: point.comment, id: point.id, imageUri: point.photos[0]}));
    setMarkers(markersProject);

}