import { useState, useEffect, useMemo, useCallback } from "react";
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

  // Filtre activé depuis la timeline (type/poi/date/action)
  const [timelineFilter, setTimelineFilter] = useState<{ typeId?: number | null; poiId?: number | null; date?: string; type?: "install" | "remove" } | null>(null);

  // État de l'événement sélectionné
  const selectedEventId = useMemo(
    () => useSelectedEventId(searchParams),
    [searchParams.get("eventId")],
  );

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

  // Réinitialiser le filtre timeline quand l'événement change
  useEffect(() => {
    setTimelineFilter(null);
  }, [selectedEventId]);

  const handleTimelineFilterChange = useCallback(
    (filter: { typeId?: number | null; poiId?: number | null; date?: string; type?: "install" | "remove" } | null) => {
      console.log("Timeline filter clicked:", filter);

      // Recentrer la carte sur le POI lié pour un retour visuel immédiat
      if (filter?.poiId) {
        const poi = pois.find((p: any) => p.id === filter.poiId);
        if (poi && typeof poi.lat === "number" && typeof poi.lon === "number") {
          const params = new URLSearchParams(searchParams);
          params.set("lat", String(poi.lat));
          params.set("lon", String(poi.lon));
          if (!params.get("zoom")) params.set("zoom", "18");
          setSearchParams(params, { replace: true });
        }
      }

      setTimelineFilter((prev) => {
        const same =
          prev?.typeId === filter?.typeId &&
          prev?.poiId === filter?.poiId &&
          prev?.date === filter?.date &&
          prev?.type === filter?.type;
        const newFilter = same ? null : filter;
        console.log("Previous filter:", prev, "New filter:", newFilter);
        return newFilter;
      });
    },
    [pois, searchParams, setSearchParams],
  );

  // Filtrer les équipements par POIs ET par types sélectionnés
  const filteredEquipments = useMemo(
    () =>
      filterEquipmentsByPoisAndTypes(filteredPois, equipments, selectedTypeIds),
    [filteredPois, equipments, selectedTypeIds],
  );

  const timelineFilteredEquipments = useMemo(() => {
    if (!timelineFilter) return filteredEquipments;

    const sameOrBeforeDay = (a?: string | null, b?: string | null) => {
      if (!a || !b) return false;
      const da = new Date(a);
      const db = new Date(b);
      if (Number.isNaN(da.getTime()) || Number.isNaN(db.getTime())) return false;
      // Comparer à la précision du jour
      const d1 = new Date(da.getFullYear(), da.getMonth(), da.getDate());
      const d2 = new Date(db.getFullYear(), db.getMonth(), db.getDate());
      return d1.getTime() <= d2.getTime();
    };

    const isSameDay = (a?: string | null, b?: string | null) => {
      if (!a || !b) return false;
      const da = new Date(a);
      const db = new Date(b);
      if (Number.isNaN(da.getTime()) || Number.isNaN(db.getTime())) return false;
      return (
        da.getFullYear() === db.getFullYear() &&
        da.getMonth() === db.getMonth() &&
        da.getDate() === db.getDate()
      );
    };

    return filteredEquipments.filter((eq: any) => {
      const poi = pois.find((p: any) => p.id === eq.poiId);
      const installAt = eq.installAt || poi?.expectedInstall || null;
      const removeAt = eq.removeAt || poi?.expectedRemove || null;

      // Clic sur symbole d'installation: afficher tous les équipements installés le même jour ou avant
      if (timelineFilter.type === "install" && timelineFilter.date) {
        return sameOrBeforeDay(installAt, timelineFilter.date);
      }

      // Clic sur symbole de dépose: masquer les équipements déposés le même jour ou avant
      if (timelineFilter.type === "remove" && timelineFilter.date) {
        // Demande: masquer les équipements déposés le même jour ou avant la date cliquée
        // => on garde tous ceux qui sont déposés APRÈS cette date
        return !sameOrBeforeDay(removeAt, timelineFilter.date);
      }

      return true;
    });
  }, [filteredEquipments, timelineFilter, pois]);

  const timelineFilteredPois = useMemo(() => {
    if (!timelineFilter) return filteredPois;
    // Afficher les POI qui ont au moins un équipement visible après le filtre (ne pas restreindre au POI cliqué)
    const visiblePoiIds = new Set<number>();
    timelineFilteredEquipments.forEach((eq: any) => visiblePoiIds.add(eq.poiId));
    return filteredPois.filter((p: any) => visiblePoiIds.has(p.id));
  }, [filteredPois, timelineFilter, timelineFilteredEquipments]);

  // Extraire les géométries de l'événement sélectionné
  const allProjectGeometries = useMemo(
    () => getProjectGeometries(selectedEventId, events),
    [selectedEventId, events],
  );

  // Timeline des poses prévues (par équipement, pas par POI)
  const timelineEvents = useMemo(() => {
    if (!selectedEvent) return [];

    const eventStart = new Date(selectedEvent.startDate);
    const eventEnd = new Date(selectedEvent.endDate);

    // Construire des événements par équipement
    const events = filteredEquipments.map((eq: any, index: number) => {
      const poi = filteredPois.find((p: any) => p.id === eq.poiId) || pois.find((p: any) => p.id === eq.poiId);
      const visual = equipmentVisualMap.get(eq.typeId);
      const equipmentType = equipmentTypes.find((t: any) => t.id === eq.typeId);

      const installAt = eq.installAt || poi?.expectedInstall || null;
      const removeAt = eq.removeAt || poi?.expectedRemove || null;

      const result: any[] = [];

      if (installAt) {
        result.push({
          id: `eq-${eq.id}-install`,
          title: poi?.name || `POI #${eq.poiId}`,
          startDate: installAt,
          type: "install" as const,
          equipmentColor: visual?.color,
          equipmentShape: visual?.shape,
          equipmentTypeName: equipmentType?.name,
          equipmentTypeId: eq.typeId,
          poiId: eq.poiId,
        });
      } else {
        // Répartition si aucune date définie
        const dayRange = Math.max(1, Math.ceil((eventEnd.getTime() - eventStart.getTime()) / (24 * 60 * 60 * 1000)));
        const eqPosition = (index / Math.max(1, filteredEquipments.length)) * dayRange;
        const fallbackInstall = new Date(eventStart.getTime() + eqPosition * 24 * 60 * 60 * 1000);
        result.push({
          id: `eq-${eq.id}-install`,
          title: poi?.name || `POI #${eq.poiId}`,
          startDate: fallbackInstall.toISOString(),
          type: "install" as const,
          equipmentColor: visual?.color,
          equipmentShape: visual?.shape,
          equipmentTypeName: equipmentType?.name,
          equipmentTypeId: eq.typeId,
          poiId: eq.poiId,
        });
      }

      if (removeAt) {
        result.push({
          id: `eq-${eq.id}-remove`,
          title: poi?.name || `POI #${eq.poiId}`,
          startDate: removeAt,
          type: "remove" as const,
          equipmentColor: visual?.color,
          equipmentShape: visual?.shape,
          equipmentTypeName: equipmentType?.name,
          equipmentTypeId: eq.typeId,
          poiId: eq.poiId,
        });
      }

      return result;
    }).flat();

    return events.filter(Boolean).sort(
      (a: any, b: any) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime(),
    );
  }, [selectedEvent, filteredEquipments, filteredPois, equipmentVisualMap, equipmentTypes, pois]);

  const timelineRange = useMemo(() => {
    // Toujours utiliser les dates de l'événement sélectionné pour les bornes de la timeline
    if (selectedEvent?.startDate && selectedEvent?.endDate) {
      return {
        start: selectedEvent.startDate,
        end: selectedEvent.endDate
      };
    }
    return null;
  }, [selectedEvent]);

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
      <SearchBar isMenuExpanded={isMenuExpanded} />
      {selectedEvent && timelineRange && (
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
              <span style={{ fontWeight: 600, fontSize: "0.85rem", color: "#4A4A4A" }}>
                {new Date().toLocaleDateString("fr-FR", {
                  weekday: "long",
                  day: "2-digit",
                  month: "long",
                })}
              </span>
            </div>
            <Timeline
              events={timelineEvents}
              rangeStart={timelineRange?.start}
              rangeEnd={timelineRange?.end}
              eventName={selectedEvent?.title}
              onEventFilterChange={handleTimelineFilterChange}
            />
          </div>
        </div>
      )}
      {!isPlacementMode && !showSuccessIndicator && (
        <PlacementModeButton />
      )}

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
        pois={timelineFilteredPois}
        equipments={timelineFilteredEquipments}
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
      <ExportModal mapInstance={map} />

      <MapControls mapInstance={map} />

      <Outlet
        context={{ osmFeatures, equipmentTypes, pois, equipments, events }}
      />
    </div>
  );
}
