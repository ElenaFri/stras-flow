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
import { POIInfoModal } from "~/components/map/POIInfoModal";
import { ExportModal } from "~/components/export/ExportModal";
import { SearchBar } from "~/components/map/SearchBar";
import { PlacementModeButton } from "~/components/map/PlacementModeButton";
import { AttentionPointButton } from "~/components/map/AttentionPointButton";
import { EquipmentCreationButton } from "~/components/map/EquipmentCreationButton";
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
  const [typesRes, poisRes, equipmentsRes, eventsRes, attentionPointsRes] = await Promise.all([
    fetch(`${API_BASE_URL}/types`),
    fetch(`${API_BASE_URL}/points`),
    fetch(`${API_BASE_URL}/equipments`),
    fetch(`${API_BASE_URL}/events`),
    fetch(`${API_BASE_URL}/attention-points`),
  ]);

  return {
    equipmentTypes: typesRes.ok ? await typesRes.json() : [],
    pois: poisRes.ok ? await poisRes.json() : [],
    equipments: equipmentsRes.ok ? await equipmentsRes.json() : [],
    events: eventsRes.ok ? await eventsRes.json() : [],
    attentionPoints: attentionPointsRes.ok ? await attentionPointsRes.json() : [],
    osmFeatures: null,
  };
}

// Cache côté client pour les données statiques
let clientTypesCache: any[] | null = null;
let clientTypesCacheTime = 0;
const CLIENT_CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Fonction pour réinitialiser le cache (utile pour les tests)
export function clearClientCache() {
  clientTypesCache = null;
  clientTypesCacheTime = 0;
}

// ClientLoader pour l'auth check et le cache côté client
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

  // Récupérer les données du serveur
  const serverData = await serverLoader();

  // Utiliser le cache pour les types d'équipement (données statiques)
  const now = Date.now();
  if (clientTypesCache && (now - clientTypesCacheTime) < CLIENT_CACHE_DURATION) {
    return { ...serverData, equipmentTypes: clientTypesCache };
  }

  // Mettre en cache pour la prochaine fois
  clientTypesCache = serverData.equipmentTypes;
  clientTypesCacheTime = now;

  return serverData;
}

export { action } from "./map.actions";

// Forcer la revalidation après les actions pour rafraîchir les équipements
export function shouldRevalidate({
  currentUrl,
  nextUrl,
  formMethod,
  defaultShouldRevalidate
}: any) {
  // Toujours revalider après une action POST (création/modification/suppression)
  if (formMethod === "POST" || formMethod === "DELETE" || formMethod === "PATCH") {
    return true;
  }

  // Comportement par défaut pour les autres cas
  return defaultShouldRevalidate;
}

export const ssr = false;

export default function MapView() {
  const { equipmentTypes, pois, equipments, events, attentionPoints } =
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

  // État du filtre POI terminés
  const [showCompletedPois, setShowCompletedPois] = useState(false);

  // État du filtre timeline
  const [timelineFilter, setTimelineFilter] = useState<{ typeId?: number | null; poiId?: number | null; date?: string; type?: "install" | "remove" } | null>(null);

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
  const isAttentionPointMode = searchParams.get("mode") === "attentionPoint";
  const isEquipmentPlacementMode =
    searchParams.get("mode") === "equipmentPlacement";
  const isDrawingMode = searchParams.get("drawing") === "true";
  const currentZoneName = searchParams.get("currentZoneName") || "";
  const currentZoneType = searchParams.get("currentZoneType") || "ZONE";
  const searchTerm = searchParams.get("search") || "";
  const searchTrigger = searchParams.get("searchTrigger");

  // Gérer l'affichage de l'indicateur de succès après ajout
  useEffect(() => {
    if (searchParams.get("poiCreated") === "true" || searchParams.get("attentionPointCreated") === "true") {
      setShowSuccessIndicator(true);

      // Nettoyer le flag et masquer l'indicateur après 3 secondes
      const params = new URLSearchParams(searchParams);
      params.delete("poiCreated");
      params.delete("attentionPointCreated");
      setSearchParams(params, { replace: true });

      setTimeout(() => {
        setShowSuccessIndicator(false);
      }, 3000);
    }
  }, [searchParams.get("poiCreated"), searchParams.get("attentionPointCreated")]);

  // Gérer la touche Échap pour annuler le mode placement
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        const params = new URLSearchParams(searchParams);

        if (isPlacementMode || isAttentionPointMode) {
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
    isAttentionPointMode,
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

  // Mapping visuel pour la timeline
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

  // Filtrer les POI par événement sélectionné et par statut treated
  const filteredPois = useMemo(
    () => {
      const eventPois = filterPoisByEvent(selectedEventId, pois);
      // Filtrer selon le statut treated
      return eventPois.filter((poi: any) =>
        showCompletedPois ? poi.treated === true : poi.treated !== true
      );
    },
    [selectedEventId, pois, showCompletedPois],
  );

  // Récupérer l'événement sélectionné complet
  const selectedEvent = useMemo(
    () => events.find((e: any) => e.id === selectedEventId),
    [selectedEventId, events],
  );

  // Filtrer les points d'attention par événement sélectionné
  const filteredAttentionPoints = useMemo(
    () => attentionPoints.filter((ap: any) => ap.eventId === selectedEventId),
    [selectedEventId, attentionPoints],
  );

  // Filtrer les équipements par POIs ET par types sélectionnés
  const filteredEquipments = useMemo(
    () =>
      filterEquipmentsByPoisAndTypes(filteredPois, equipments, selectedTypeIds, selectedEventId),
    [filteredPois, equipments, selectedTypeIds, selectedEventId],
  );

  // Filtrer par timeline (pose d'équipement)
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
      const poi = filteredPois.find((p: any) => p.id === eq.poiId);
      const installAt = eq.installAt || poi?.expectedInstall || null;
      const removeAt = eq.removeAt || poi?.expectedRemove || null;

      const filterDate = timelineFilter.date;
      const filterType = timelineFilter.type;
      const filterPoiId = timelineFilter.poiId;

      // Filtrage POI si spécifié
      if (filterPoiId !== undefined && filterPoiId !== null && eq.poiId !== filterPoiId) {
        return false;
      }

      if (filterType === "install") {
        return isSameDay(installAt, filterDate);
      } else if (filterType === "remove") {
        return isSameDay(removeAt, filterDate);
      } else {
        // Pas de type spécifique : on affiche si déjà installé (installAt <= filterDate)
        return sameOrBeforeDay(installAt, filterDate);
      }
    });
  }, [filteredEquipments, filteredPois, timelineFilter]);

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

  // Ajouter les géométries temporaires des searchParams (pendant la création d'événement)
  const allGeometriesWithTemp = useMemo(() => {
    const securityZonesStr = searchParams.get("securityZones");
    if (!securityZonesStr) return allProjectGeometries;

    try {
      const tempZones = JSON.parse(securityZonesStr);
      if (!Array.isArray(tempZones) || tempZones.length === 0) {
        return allProjectGeometries;
      }

      // Ajouter les zones temporaires (elles n'ont pas encore d'eventId)
      const tempGeometries = tempZones.map((zone: any) => ({
        coordinates: zone.geometry,
        name: zone.name,
        color: zone.color || "#8A33A6",
        type: zone.type || "ZONE",
        eventId: selectedEventId || 0, // Pas encore d'ID
      }));

      return [...allProjectGeometries, ...tempGeometries];
    } catch (e) {
      console.error("Erreur parsing securityZones:", e);
      return allProjectGeometries;
    }
  }, [allProjectGeometries, searchParams, selectedEventId]);

  // Timeline des poses prévues (par équipement, pas par POI)
  const timelineEvents = useMemo(() => {
    if (!selectedEvent) return [];

    // Construire des événements par équipement - UNIQUEMENT ceux avec des dates réelles
    const events = filteredEquipments
      .map((eq: any) => {
        const visual = equipmentVisualMap.get(eq.typeId);
        const equipmentType = equipmentTypes.find((t: any) => t.id === eq.typeId);

        const installAt = eq.installAt || null;
        const removeAt = eq.removeAt || null;

        const result: any[] = [];

        // Ajouter l'événement de pose UNIQUEMENT s'il a une date
        if (installAt) {
          result.push({
            id: `eq-${eq.id}-install`,
            title: `Équipement #${eq.id}`,
            startDate: installAt,
            type: "install" as const,
            equipmentColor: visual?.color,
            equipmentShape: visual?.shape,
            equipmentTypeName: equipmentType?.name,
            equipmentTypeId: eq.typeId,
            poiId: eq.poiId,
            elements: eq.elements || 1,
            lat: eq.lat,
            lon: eq.lon,
          });
        }

        // Ajouter l'événement de dépôt UNIQUEMENT s'il a une date
        if (removeAt) {
          result.push({
            id: `eq-${eq.id}-remove`,
            title: `Équipement #${eq.id}`,
            startDate: removeAt,
            type: "remove" as const,
            equipmentColor: visual?.color,
            equipmentShape: visual?.shape,
            equipmentTypeName: equipmentType?.name,
            equipmentTypeId: eq.typeId,
            poiId: eq.poiId,
            elements: eq.elements || 1,
            lat: eq.lat,
            lon: eq.lon,
          });
        }

        return result;
      })
      .flat();

    return events.filter(Boolean).sort(
      (a: any, b: any) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime(),
    );
  }, [selectedEvent, filteredEquipments, equipmentVisualMap, equipmentTypes]);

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

  // Réinitialiser le filtre timeline quand l'événement change
  useEffect(() => {
    setTimelineFilter(null);
  }, [selectedEventId]);

  const handleTimelineFilterChange = useCallback(
    (filter: { typeId?: number | null; poiId?: number | null; date?: string; type?: "install" | "remove"; lat?: number; lon?: number } | null) => {
      console.log("Timeline filter clicked:", filter);

      // Zoomer sur l'équipement si les coordonnées sont disponibles
      if (filter?.lat !== undefined && filter?.lon !== undefined) {
        const params = new URLSearchParams(searchParams);
        params.set("lat", String(filter.lat));
        params.set("lon", String(filter.lon));
        params.set("zoom", "19"); // Zoom plus proche pour voir l'équipement
        setSearchParams(params, { replace: true });
      } else if (filter?.poiId) {
        // Fallback: recentrer sur le POI si pas de coordonnées directes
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
        return same ? null : filter;
      });
    },
    [pois, searchParams, setSearchParams],
  );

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
      <EventHeader isMenuExpanded={isMenuExpanded} eventId={selectedEventId} />
      <SideMenu onExpandedChange={setIsMenuExpanded} />
      {!isMenuExpanded && (
        <>
          <SearchBar isMenuExpanded={isMenuExpanded} />
          {!isPlacementMode && !isAttentionPointMode && !isEquipmentPlacementMode && (
            <>
              <PlacementModeButton />
              <AttentionPointButton />
              <EquipmentCreationButton />
            </>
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

          {/* Bouton afficher POI terminés */}
          <button
            onClick={() => setShowCompletedPois(!showCompletedPois)}
            style={{
              position: "absolute",
              top: "20px",
              right: "80px",
              padding: "10px 16px",
              borderRadius: "24px",
              border: "none",
              backgroundColor: showCompletedPois ? "#4CAF50" : "white",
              color: showCompletedPois ? "white" : "#4A5568",
              cursor: "pointer",
              boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
              fontSize: "14px",
              fontWeight: 600,
              zIndex: 1000,
              transition: "all 0.2s",
              whiteSpace: "nowrap",
            }}
            title={showCompletedPois ? "Voir les POI en cours" : "Voir les POI terminés"}
          >
            {showCompletedPois ? "✓ POI terminés" : "POI en cours"}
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

      {isAttentionPointMode && (
        <PlacementIndicator
          isWaitingForCoordinates={false}
          message="Cliquez sur la carte pour créer un point d'attention"
        />
      )}

      {isDrawingMode && currentZoneName && (
        <PlacementIndicator
          isWaitingForCoordinates={false}
          message={
            currentZoneType === "PARCOURS"
              ? `Dessinez "${currentZoneName}" : cliquez pour ajouter des points, terminez avec Entrée ou le bouton Valider`
              : `Dessinez "${currentZoneName}" : cliquez pour ajouter des points, terminez en cliquant sur le 1er point`
          }
        />
      )}

      {showSuccessIndicator && (
        <PlacementIndicator
          isWaitingForCoordinates={false}
          message={
            searchParams.get("attentionPointCreated") === "true"
              ? "Point d'attention ajouté avec succès !"
              : "Point à sécuriser ajouté avec succès !"
          }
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
        eventPerimeters={allGeometriesWithTemp.map(g => ({
          coordinates: g.coordinates,
          name: g.name,
          color: g.color,
          type: g.type,
          eventId: g.eventId
        }))}
        selectedEventId={selectedEventId}
        searchParams={searchParams}
        attentionPoints={filteredAttentionPoints}
        selectedTypeIds={selectedTypeIds}
        isDrawingMode={isDrawingMode}
        onZoneComplete={setSearchParams}
      />

      <POIInfoModal pois={timelineFilteredPois} />

      {selectedEvent && timelineRange && (
        <div
          style={{
            position: "absolute",
            bottom: "18px",
            left: "60px",
            width: "35%",
            maxWidth: "750px",
            zIndex: 650,
            overflow: "visible",
          }}
        >
          <div
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.95)",
              borderRadius: "10px",
              padding: "10px",
              boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
            }}
          >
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

      <ConfirmationPopup />
      {!isMenuExpanded && <ExportModal mapInstance={map} />}

      {!isMenuExpanded && <MapControls mapInstance={map} />}

      <Outlet
        context={{ osmFeatures, equipmentTypes, pois, equipments, events }}
      />
    </div>
  );
}
