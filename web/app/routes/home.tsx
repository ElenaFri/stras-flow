import type { Route } from "./+types/home";
import MapView from "./map";

export function meta({ }: Route.MetaArgs) {
  return [
    { title: "Stras' Flow" },
    { name: "description", content: "Planification d'événements à Strasbourg" },
  ];
}

export default function Home() {
  return <MapView />;
}
