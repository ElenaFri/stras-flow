import { Project } from "./types";


export async function getOneProject(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Impossible de télécharger le projet");
  return res.json();
}
