import { Project } from "./types";


export async function getOneProject(url: string): Promise<Project>
{
    const res = await fetch(url)
    if (!res.ok)
    {
      const msg = await res.text();
      throw new Error(msg);
    }
    const project: Project = await res.json();
    return project;
}