import { useState, useEffect, useMemo } from "react";
import {
  useLoaderData,
  useSearchParams,
  redirect,
  Outlet,
} from "react-router";
import type { EquipmentType } from "~/components/map/types";
import { API_BASE_URL } from "~/components/map/constants";
import { ConfirmationPopup } from "~/components/map/ConfirmationPopup";
import { PlacementIndicator } from "~/components/map/PlacementIndicator";
import { MapClient } from "~/components/map/MapClient";
import { MapControls } from "~/components/map/MapControls";
import { ExportModal } from "~/components/export/ExportModal";
import { SearchBar } from "~/components/map/SearchBar";
import { PlacementModeButton } from "~/components/map/PlacementModeButton";
import { SideMenu } from "~/components/map/SideMenu";
import { EquipmentTypeFilter } from "~/components/map/EquipmentTypeFilter";
import { Filter } from "lucide-react";
import { EventHeader } from "~/components/shared/EventHeader";
import { Timeline } from "~/components/Timeline";
import {
  searchOSMFeatures,
  formatSearchResults,
} from "~/components/map/utils/searchHelpers";
import {
  useSelectedEventId,
  getProjectGeometries,
  filterPoisByEvent,
  filterEquipmentsByPoisAndTypes,
  mapEquipmentTypesToFrontend,
} from "./map.utils";

type EquipmentShape = "circle" | "square" | "diamond" | "triangle";

export function meta() {
  return [
    { title: "Stras' Flow" },
    { name: "description", content: "Planification d'événements à Strasbourg" },
  ];
}

// Loader
export async function loader() {
  const [typesRes, poisRes, equipmentsRes, eventsRes] = await Promise.all([
    fetch(`${API_BASE_URL}/types`),
    fetch(`${API_BASE_URL}/points`),
    fetch(`${API_BASE_URL}/equipments`),
    fetch(`${API_BASE_URL}/events`),
  ]);

  return {
    equipmentTypes: typesRes.ok ? await typesRes.json() : [],
    pois: poisRes.ok ? await poisRes.json() : [],
    equipments: equipmentsRes.ok ? await equipmentsRes.json() : [],
    events: eventsRes.ok ? await eventsRes.json() : [],
    osmFeatures: null, // Sera chargé côté client
  };
}

// ClientLoader pour l'auth check (s'exécute après le loader serveur)
export async function clientLoader({
  serverLoader,
}: {
  serverLoader: () => Promise<any>;
}) {
  // Vérifier l'authentification côté client
  if (
    typeof window !== "undefined" &&
    sessionStorage.getItem("authenticated") !== "true"
  ) {
    throw redirect("/");
  }

  // Retourner les données du loader serveur
  return serverLoader();
}

export { action } from "./map.actions";

export const ssr = false;

export default function MapView() {
  const { equipmentTypes, pois, equipments, events } =
    useLoaderData<typeof clientLoader>();
  const [searchParams, setSearchParams] = useSearchParams();

  // État Leaflet (nécessaire pour DOM)
  const [map, setMap] = useState<any>(null);
  const [osmFeatures, setOsmFeatures] = useState<any>(null);

  // État du menu déployé
  const [isMenuExpanded, setIsMenuExpanded] = useState(false);

  // État de l'indicateur de placement
  const [showSuccessIndicator, setShowSuccessIndicator] = useState(false);

  // État du filtre de types d'équipements
  const [showTypeFilter, setShowTypeFilter] = useState(false);
  const [selectedTypeIds, setSelectedTypeIds] = useState<number[]>(
    equipmentTypes.map((t: EquipmentType) => t.id), // Tous sélectionnés par défaut
  );

  // État de l'événement sélectionné - persister dans sessionStorage
  const selectedEventId = useMemo(
    () => useSelectedEventId(searchParams),
    [searchParams.get("eventId")],
  );

  // Restaurer l'événement sélectionné dans l'URL si absent
  useEffect(() => {
    if (!searchParams.get("eventId") && selectedEventId) {
      setSearchParams((prev) => {
        const params = new URLSearchParams(prev);
        params.set("eventId", selectedEventId.toString());
        return params;
      }, { replace: true });
    }
  }, [selectedEventId, searchParams, setSearchParams]);

  // État depuis URL
  const isPlacementMode = searchParams.get("mode") === "placement";
  const isEquipmentPlacementMode =
    searchParams.get("mode") === "equipmentPlacement";
  const searchTerm = searchParams.get("search") || "";
  const searchTrigger = searchParams.get("searchTrigger");

  // Gérer l'affichage de l'indicateur de succès après ajout
  useEffect(() => {
    if (searchParams.get("poiCreated") === "true") {
      setShowSuccessIndicator(true);

      // Nettoyer le flag et masquer l'indicateur après 3 secondes
      const params = new URLSearchParams(searchParams);
      params.delete("poiCreated");
      setSearchParams(params, { replace: true });

      setTimeout(() => {
        setShowSuccessIndicator(false);
      }, 3000);
    }
  }, [searchParams.get("poiCreated")]);

  // Gérer la touche Échap pour annuler le mode placement
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        const params = new URLSearchParams(searchParams);

        if (isPlacementMode) {
          // Annuler le mode placement de POI
          params.delete("mode");
          setSearchParams(params);
        } else if (isEquipmentPlacementMode) {
          // Annuler le mode placement d'équipement et revenir à la modal
          params.delete("mode");
          setSearchParams(params);
        }
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [
    isPlacementMode,
    isEquipmentPlacementMode,
    searchParams,
    setSearchParams,
  ]);

  // Calculer les résultats de recherche de manière dérivée (pas de useState)
  const searchResults = useMemo(() => {
    if (!searchTrigger || !searchTerm || !osmFeatures) {
      return [];
    }
    return formatSearchResults(searchOSMFeatures(searchTerm, osmFeatures));
  }, [searchTrigger, searchTerm, osmFeatures]);

  // Recentrage supprimé : la carte reste à sa position actuelle

  // Types frontend
  const frontendTypes = useMemo(
    () => mapEquipmentTypesToFrontend(equipmentTypes),
    [equipmentTypes],
  );

  const equipmentVisualMap = useMemo(() => {
    const visual = new Map<number, { color: string; shape: EquipmentShape }>();

    // Mapping spécifique par nom de type
    const specificMapping: Record<string, { color: string; shape: EquipmentShape }> = {
      "Véhicules": { color: "#9C27B0", shape: "square" }, // Carré violet
      "Glissières béton armé": { color: "#757575", shape: "square" }, // Carré gris
      "Blocs de béton": { color: "#616161", shape: "square" }, // Carré gris foncé
      "Barrières Vauban": { color: "#FF9800", shape: "diamond" }, // Losange orange
      "Barrières Héras": { color: "#FF5722", shape: "diamond" }, // Losange rouge-orange
      "Obstacles": { color: "#F44336", shape: "triangle" }, // Triangle rouge
      "Engins de blocage": { color: "#2196F3", shape: "circle" }, // Cercle bleu
    };

    // Couleurs et formes par défaut pour types non spécifiés
    const defaultColors = ["#4CAF50", "#00BCD4", "#CDDC39", "#E91E63", "#009688"];
    const defaultShapes: EquipmentShape[] = ["circle", "square", "diamond", "triangle"];

    equipmentTypes.forEach((type, idx) => {
      const mapping = specificMapping[type.name];
      if (mapping) {
        visual.set(type.id, mapping);
      } else {
        // Utiliser les valeurs par défaut pour les types non spécifiés
        visual.set(type.id, {
          color: defaultColors[idx % defaultColors.length],
          shape: defaultShapes[idx % defaultShapes.length],
        });
      }
    });

    return visual;
  }, [equipmentTypes]);

  // Filtrer les POI par événement sélectionné
  const filteredPois = useMemo(
    () => filterPoisByEvent(selectedEventId, pois),
    [selectedEventId, pois],
  );

  const selectedEvent = useMemo(
    () => events.find((e: any) => e.id === selectedEventId) || null,
    [events, selectedEventId],
  );

  // Filtrer les équipements par POIs ET par types sélectionnés
  const filteredEquipments = useMemo(
    () =>
      filterEquipmentsByPoisAndTypes(filteredPois, equipments, selectedTypeIds),
    [filteredPois, equipments, selectedTypeIds],
  );

  // Extraire les géométries de l'événement sélectionné
  const allProjectGeometries = useMemo(
    () => getProjectGeometries(selectedEventId, events),
    [selectedEventId, events],
  );

  // Timeline des poses prévues
  const timelineEvents = useMemo(() => {
    const poses = filteredPois
      .map((poi: any) => {
        const dateValue = poi.expectedInstall;
        if (!dateValue) return null;
        const parsed = new Date(dateValue);
        if (Number.isNaN(parsed.getTime())) return null;

        // Trouver l'équipement associé
        const equipment = filteredEquipments.find((eq: any) => eq.poiId === poi.id);
        const visual = equipment ? equipmentVisualMap.get(equipment.typeId) : null;
        const equipmentType = equipment ? equipmentTypes.find((t: any) => t.id === equipment.typeId) : null;

        return {
          id: `install-${poi.id}`,
          title: poi.name || `POI #${poi.id}`,
          startDate: dateValue,
          type: "install" as const,
          equipmentColor: visual?.color,
          equipmentShape: visual?.shape,
          equipmentTypeName: equipmentType?.name,
        };
      })
      .filter(Boolean);

    const deposes = filteredPois
      .map((poi: any) => {
        const dateValue = poi.expectedRemove;
        if (!dateValue) return null;
        const parsed = new Date(dateValue);
        if (Number.isNaN(parsed.getTime())) return null;

        // Trouver l'équipement associé
        const equipment = filteredEquipments.find((eq: any) => eq.poiId === poi.id);
        const visual = equipment ? equipmentVisualMap.get(equipment.typeId) : null;
        const equipmentType = equipment ? equipmentTypes.find((t: any) => t.id === equipment.typeId) : null;

        return {
          id: `remove-${poi.id}`,
          title: poi.name || `POI #${poi.id}`,
          startDate: dateValue,
          type: "remove" as const,
          equipmentColor: visual?.color,
          equipmentShape: visual?.shape,
          equipmentTypeName: equipmentType?.name,
        };
      })
      .filter(Boolean);

    return [...poses, ...deposes]
      .sort(
        (a: any, b: any) =>
          new Date(a.startDate).getTime() - new Date(b.startDate).getTime(),
      );
  }, [filteredPois, filteredEquipments, equipmentVisualMap]);

  const timelineRange = useMemo(() => {
    const start = selectedEvent?.startDate;
    const end = selectedEvent?.endDate;

    if (start && end) return { start, end };

    const dates = timelineEvents
      .map((e: any) => e.startDate)
      .filter(Boolean)
      .sort();

    if (dates.length >= 2) {
      return { start: dates[0], end: dates[dates.length - 1] };
    }
    if (dates.length === 1) {
      const only = dates[0];
      const d = new Date(only).getTime();
      const plusWeek = new Date(d + 7 * 24 * 60 * 60 * 1000).toISOString();
      return { start: only, end: plusWeek };
    }
    return null;
  }, [selectedEvent, timelineEvents]);

  return (
    <div
      style={{
        height: "100vh",
        width: "100%",
        position: "relative",
        backgroundColor: "#58A84C",
        overflow: "hidden",
      }}
    >
      <EventHeader isMenuExpanded={isMenuExpanded} />
      <SideMenu onExpandedChange={setIsMenuExpanded} />
      {!isMenuExpanded && (
        <>
          <SearchBar isMenuExpanded={isMenuExpanded} />
          {timelineEvents.length > 0 && (
            <div
              style={{
                position: "absolute",
                bottom: "18px",
                left: "18px",
                width: "360px",
                zIndex: 650,
                overflow: "visible",
              }}
            >
              <div
                style={{
                  backgroundColor: "rgba(255, 255, 255, 0.9)",
                  borderRadius: "10px",
                  padding: "10px",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                  backdropFilter: "blur(4px)",
                  overflow: "visible",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    gap: "8px",
                    fontWeight: 700,
                    color: "#000",
                    marginBottom: "6px",
                    fontSize: "0.9rem",
                  }}
                >
                  <span>{selectedEvent?.title || "Timeline des poses prévues"}</span>
                  <span style={{ fontWeight: 600, fontSize: "0.85rem", color: "#4A4A4A" }}>
                    {new Date().toLocaleDateString("fr-FR", {
                      weekday: "long",
                      day: "2-digit",
                    })}
                  </span>
                </div>
                <Timeline
                  events={timelineEvents}
                  rangeStart={timelineRange?.start}
                  rangeEnd={timelineRange?.end}
                  eventName={selectedEvent?.title}
                />
              </div>
            </div>
          )}
          {!isPlacementMode && !showSuccessIndicator && <PlacementModeButton />}

          {/* Bouton filtre équipements */}
          <button
            onClick={() => setShowTypeFilter(!showTypeFilter)}
            style={{
              position: "absolute",
              top: "20px",
              right: "20px",
              width: "48px",
              height: "48px",
              borderRadius: "50%",
              border: "none",
              backgroundColor: showTypeFilter ? "white" : "#8A33A6",
              color: showTypeFilter ? "#8A33A6" : "white",
              cursor: "pointer",
              boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1000,
              transition: "all 0.2s",
            }}
            title="Filtrer les équipements par type"
          >
            <Filter size={24} />
          </button>

          {/* Panel de filtre des équipements */}
          {showTypeFilter && (
            <EquipmentTypeFilter
              equipmentTypes={equipmentTypes}
              selectedTypeIds={selectedTypeIds}
              onSelectionChange={setSelectedTypeIds}
              onClose={() => setShowTypeFilter(false)}
            />
          )}
        </>
      )}

      {isPlacementMode && (
        <PlacementIndicator isWaitingForCoordinates={false} />
      )}

      {showSuccessIndicator && (
        <PlacementIndicator
          isWaitingForCoordinates={false}
          message="Point à sécuriser ajouté avec succès !"
          type="success"
        />
      )}

      <MapClient
        pois={filteredPois}
        equipments={filteredEquipments}
        frontendTypes={frontendTypes}
        osmFeatures={osmFeatures}
        searchResults={searchResults}
        onMapReady={setMap}
        onOsmFeaturesLoad={setOsmFeatures}
        eventPerimeters={allProjectGeometries.map(g => ({
          coordinates: g.coordinates,
          name: g.name,
          color: g.color,
          type: g.type,
          eventId: g.eventId
        }))}
        selectedEventId={selectedEventId}
        searchParams={searchParams}
      />

      <ConfirmationPopup />
      {!isMenuExpanded && <ExportModal mapInstance={map} />}

      {!isMenuExpanded && <MapControls mapInstance={map} />}

      <Outlet
        context={{ osmFeatures, equipmentTypes, pois, equipments, events }}
      />
    </div>
  );
}
