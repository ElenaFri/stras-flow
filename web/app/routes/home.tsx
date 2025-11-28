import type { Route } from "./+types/home";
import { redirect } from "react-router";

export function meta(_args: Route.MetaArgs) {
  return [
    { title: "Stras' Flow" },
    { name: "description", content: "Planification d'événements à Strasbourg" },
  ];
}

export async function loader() {
  return redirect("/map");
}

export default function Home() {
  return null;
}
