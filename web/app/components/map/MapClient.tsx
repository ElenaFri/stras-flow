import { useEffect, useState, useRef } from "react";
import { useNavigate, useRevalidator, Form, useSubmit, useLocation } from "react-router";
import { toast } from "~/utils/toast";
import type { POI, BackendEquipment, FrontendEquipmentType } from "./types";
import type { AttentionPoint } from "~/types/calendar";
import type { SearchResult } from "./utils/searchHelpers";
import { initializeMap } from "./utils/mapInit";
import { loadOSMData } from "./utils/osmLoader";
import {
  addPOIMarkers,
  addEquipmentMarkers,
  setupEquipmentVisibility,
  clearMarkers,
  addAttentionPointMarkers,
} from "./utils/markerManager";
import { addProjectPerimeters } from "./utils/perimeterManager";
import { isPointInGeometries } from "./utils/geometry";
import { checkBuildingCollision } from "./utils/buildingCollision";
import { generateHorizontalPolyline } from "./utils/geometryRotation";
import { 
  addEquipmentPoint, 
  clearTemporaryMarkers, 
  finalizeEquipmentPlacement,
  getPlacementMessage 
} from "./utils/equipmentPlacement";
import { 
  startZoneDrawing, 
  addDrawingPoint, 
  clearZoneDrawing, 
  finalizeZoneDrawing,
  finishLineString
} from "./utils/zoneDrawing";
import { API_BASE_URL } from "./constants";
import { EquipmentDeleteModal } from "./EquipmentDeleteModal";

export interface MapClientProps {
  pois: POI[];
  equipments: BackendEquipment[];
  frontendTypes: FrontendEquipmentType[];
  osmFeatures: any;
  searchResults?: SearchResult[];
  onMapReady: (map: any) => void;
  onOsmFeaturesLoad: (features: any) => void;
  eventPerimeters?: Array<{ 
    coordinates?: any; 
    name?: string; 
    color?: string;
    type?: string;
    eventId: number 
  }>;
  selectedEventId?: number | null;
  searchParams?: URLSearchParams;
  attentionPoints?: AttentionPoint[];
  selectedTypeIds?: number[];
  isDrawingMode?: boolean;
  onZoneComplete?: (params: URLSearchParams) => void;
}

export function MapClient({
  pois,
  equipments,
  frontendTypes,
  osmFeatures: _osmFeatures,
  searchResults,
  onMapReady,
  onOsmFeaturesLoad,
  eventPerimeters,
  selectedEventId,
  searchParams: searchParamsFromParent,
  attentionPoints = [],
  selectedTypeIds = [],
  isDrawingMode = false,
  onZoneComplete,
}: MapClientProps) {
  const [map, setMap] = useState<any>(null);
  const [equipmentPoints, setEquipmentPoints] = useState<{lat: number, lon: number}[]>([]);
  const [equipmentToDelete, setEquipmentToDelete] = useState<BackendEquipment | null>(null);
  const LRef = useRef<any>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const revalidator = useRevalidator();
  const submit = useSubmit();
  
  // Utiliser searchParams des props ou créer un objet vide
  const searchParams = searchParamsFromParent || new URLSearchParams();
  
  // Extraire les valeurs pour les dépendances
  const urlLat = searchParams.get("lat");
  const urlLon = searchParams.get("lon");
  const urlZoom = searchParams.get("zoom");

  useEffect(() => {
    let mounted = true;
    let mapInstance: any = null;

    async function initLeaflet() {
      if (!mounted) return;

      mapInstance = await initializeMap();
      
      // Stocker la référence Leaflet
      const L = (await import("leaflet")).default;
      LRef.current = L;
      
      setMap(mapInstance);
      onMapReady(mapInstance);

      // Charger les données OSM pour la recherche
      try {
        const geojson = await loadOSMData();
        onOsmFeaturesLoad(geojson);
      } catch (err) {
        console.error("Erreur chargement OSM:", err);
      }
    }

    // MapClient: Initialisation Leaflet...
    initLeaflet().catch((err) => {
      console.error("MapClient: Erreur fatale:", err);
    });

    return () => {
      mounted = false;
      if (mapInstance) mapInstance.remove();
    };
  }, []);

  // useEffect pour centrer la carte selon les paramètres lat/lon/zoom de l'URL
  // UNIQUEMENT si ces paramètres sont explicitement fournis
  useEffect(() => {
    if (!map || !urlLat || !urlLon) return;

    const latNum = parseFloat(urlLat);
    const lonNum = parseFloat(urlLon);
    const zoomNum = urlZoom ? parseInt(urlZoom, 10) : 18;

    if (!isNaN(latNum) && !isNaN(lonNum)) {
      // Vérifier si la position actuelle est différente pour éviter les setView inutiles
      const currentCenter = map.getCenter();
      const currentZoom = map.getZoom();
      const distanceThreshold = 0.0001; // ~10m
      
      const needsUpdate = 
        Math.abs(currentCenter.lat - latNum) > distanceThreshold ||
        Math.abs(currentCenter.lng - lonNum) > distanceThreshold ||
        currentZoom !== zoomNum;
      
      if (needsUpdate) {
        map.setView([latNum, lonNum], zoomNum);
      }
    }
  }, [map, urlLat, urlLon, urlZoom]);

  // useEffect pour gérer l'initialisation/nettoyage du mode dessin
  useEffect(() => {
    if (!map || !LRef.current) return;

    const currentZoneType = searchParams.get("currentZoneType") || "ZONE";
    const isLineString = currentZoneType === "PARCOURS";

    if (isDrawingMode) {
      // Initialiser le mode dessin
      startZoneDrawing(map, LRef.current, isLineString);
      
      // Ajouter un gestionnaire pour la touche Entrée (terminer un parcours)
      const handleKeyPress = (e: KeyboardEvent) => {
        if (e.key === "Enter" && isLineString) {
          const canFinish = finishLineString();
          if (canFinish) {
            // Simuler la fin du dessin
            handleZoneComplete();
          }
        }
      };
      
      window.addEventListener("keydown", handleKeyPress);
      
      return () => {
        window.removeEventListener("keydown", handleKeyPress);
        if (!isDrawingMode) {
          clearZoneDrawing(map);
        }
      };
    } else {
      // Nettoyer le mode dessin
      clearZoneDrawing(map);
    }
  }, [map, isDrawingMode, searchParams.get("currentZoneType")]);
  
  const handleZoneComplete = () => {
    if (!map) return;
    
    const coordinates = finalizeZoneDrawing();
    clearZoneDrawing(map);
    
    const currentZoneName = searchParams.get("currentZoneName") || "";
    const currentZoneColor = searchParams.get("currentZoneColor") || "#8A33A6";
    const currentZoneType = searchParams.get("currentZoneType") || "ZONE";
    const securityZonesStr = searchParams.get("securityZones") || "[]";
    const securityZones = JSON.parse(securityZonesStr);
    
    const newZone: any = {
      name: currentZoneName,
      type: currentZoneType,
      geometry: {
        type: currentZoneType === "PARCOURS" ? "LineString" : "Polygon",
        coordinates: currentZoneType === "PARCOURS" ? coordinates : [coordinates],
      },
      color: currentZoneColor,
    };
    
    if (currentZoneType === "PARCOURS") {
      newZone.startTime = searchParams.get("currentStartTime") || undefined;
      const speedMin = searchParams.get("currentSpeedMin");
      const speedMax = searchParams.get("currentSpeedMax");
      if (speedMin) newZone.speedMin = parseFloat(speedMin);
      if (speedMax) newZone.speedMax = parseFloat(speedMax);
    }
    
    const updatedZones = [...securityZones, newZone];
    const params = new URLSearchParams(searchParams);
    params.set("securityZones", JSON.stringify(updatedZones));
    params.set("currentZoneName", "");
    params.delete("drawing");
    params.delete("currentZoneType");
    params.delete("currentZoneColor");
    params.delete("currentStartTime");
    params.delete("currentSpeedMin");
    params.delete("currentSpeedMax");
    
    toast.success(`${currentZoneType === "PARCOURS" ? "Parcours" : "Zone"} "${currentZoneName}" ajouté${currentZoneType === "PARCOURS" ? "" : "e"} avec succès !`);
    
    if (onZoneComplete) {
      onZoneComplete(params);
    } else {
      navigate(`${location.pathname}?${params.toString()}`, { replace: true });
    }
  };

  // useEffect pour nettoyer les marqueurs temporaires quand on quitte le mode placement
  useEffect(() => {
    if (!map) return;
    
    const mode = searchParams.get("mode");
    if (mode !== "equipmentPlacement") {
      // Nettoyer les états et les marqueurs temporaires
      clearTemporaryMarkers(map);
      setEquipmentPoints([]);
    }
  }, [map, searchParams.get("mode")]);

  // useEffect supprimé : pas de recentrage automatique

  // useEffect pour gérer les clics sur la carte (réactif aux searchParams)
  useEffect(() => {
    if (!map || !LRef.current) return;

    const handleMapClick = async (e: any) => {
      // Ignorer les clics sur les polylignes et autres éléments interactifs
      if (e.originalEvent && e.originalEvent.target && 
          e.originalEvent.target.classList && 
          (e.originalEvent.target.classList.contains('leaflet-interactive') ||
           e.originalEvent.target.tagName === 'path')) {
        return;
      }

      const mode = searchParams.get("mode");

      // Mode dessin de zone/géométrie
      if (isDrawingMode && LRef.current) {
        const clickedPoint: [number, number] = [e.latlng.lng, e.latlng.lat];
        const isComplete = addDrawingPoint(clickedPoint, map, LRef.current);
        
        if (isComplete) {
          handleZoneComplete();
          return;
        }
        return;
      }

      // Mode placement équipement
      if (mode === "equipmentPlacement") {
        const newPoint = { lat: e.latlng.lat, lon: e.latlng.lng };
        const newPoints = await addEquipmentPoint(map, equipmentPoints, newPoint);
        setEquipmentPoints(newPoints);
        return;
      }

      // Mode placement POI
      if (mode === "placement") {
        const clickedPoint: [number, number] = [e.latlng.lng, e.latlng.lat];

        if (!selectedEventId) {
          toast.warning("Veuillez sélectionner un projet avant de placer un point d'intérêt.");
          return;
        }

        if (!eventPerimeters || eventPerimeters.length === 0) {
          toast.warning("Le projet sélectionné n'a pas de périmètre défini.");
          return;
        }

        const isInside = isPointInGeometries(clickedPoint, eventPerimeters);

        if (!isInside) {
          // Soumettre via Form pour agrandir la géométrie
          const formData = new FormData();
          formData.append("intent", "expand-geometry");
          formData.append("eventId", String(selectedEventId));
          formData.append("pointLng", String(clickedPoint[0]));
          formData.append("pointLat", String(clickedPoint[1]));
          submit(formData, { method: "post", action: "/map" });
          return;
        }

        // Naviguer vers la création de POI
        const params = new URLSearchParams(searchParams);
        params.set("lat", e.latlng.lat.toString());
        params.set("lon", e.latlng.lng.toString());
        navigate(`/map/poi/new?${params.toString()}`);
      }

      // Mode placement point d'attention
      if (mode === "attentionPoint") {
        if (!selectedEventId) {
          toast.warning("Veuillez sélectionner un projet avant de placer un point d'attention.");
          return;
        }

        // Naviguer vers la création de point d'attention
        const params = new URLSearchParams(searchParams);
        params.set("lat", e.latlng.lat.toString());
        params.set("lon", e.latlng.lng.toString());
        navigate(`/map/attention-point/new?${params.toString()}`);
      }
    };

    map.on("click", handleMapClick);

    return () => {
      map.off("click", handleMapClick);
    };
  }, [map, searchParams, navigate, selectedEventId, eventPerimeters, _osmFeatures, equipmentPoints, submit]);
  
  // Fonction pour finaliser le placement d'équipement
  const handleFinalizeEquipment = async () => {
    await finalizeEquipmentPlacement(
      map,
      equipmentPoints,
      searchParams,
      _osmFeatures,
      {
        onSubmit: (formData) => {
          setEquipmentPoints([]);
          submit(formData, { method: "post", action: "/map" });
        },
        onCancel: () => setEquipmentPoints([]),
      }
    );
  };

  // Fonction pour annuler le dessin en cours
  const handleCancelEquipment = () => {
    clearTemporaryMarkers(map);
    setEquipmentPoints([]);
  };

  // useEffect séparé pour ajouter POIs et équipements quand les données changent
  useEffect(() => {
    if (!map) return;

    let cleanupVisibility: (() => void) | undefined;

    async function updateMarkers() {
      // Supprimer tous les markers existants
      await clearMarkers(map);

      // Ajouter POIs
      const poiMarkers = await addPOIMarkers({
        map,
        pois,
        equipments,
        searchParams,
        navigate,
      });

      // Ajouter points d'attention
      await addAttentionPointMarkers(map, attentionPoints);

      // Gestionnaire pour la fin de rotation
      const handleRotationEnd = (equipmentId: number, geometry: any) => {
        const formData = new FormData();
        formData.append("intent", "update-equipment");
        formData.append("equipmentId", equipmentId.toString());
        formData.append("geometry", JSON.stringify(geometry));
        submit(formData, { method: "post", action: "/map" });
      };

      // Gestionnaire pour la sélection d'équipement (pour suppression)
      const handleEquipmentSelect = (equipment: BackendEquipment) => {
        setEquipmentToDelete(equipment);
      };

      // Ajouter équipements avec gestion de rotation
      const equipmentMarkers = await addEquipmentMarkers({
        map,
        equipments,
        frontendTypes,
        pois,
        onEquipmentSelect: handleEquipmentSelect,
        onEquipmentUpdate: handleEquipmentUpdate,
        onRotationEnd: handleRotationEnd,
      });

      // Gérer la visibilité des équipements selon le zoom
      cleanupVisibility = setupEquipmentVisibility(map, equipmentMarkers, poiMarkers);
    }

    updateMarkers();

    return () => {
      if (cleanupVisibility) {
        cleanupVisibility();
      }
    };
  }, [map, pois, equipments, frontendTypes, searchParams, selectedEventId, navigate, attentionPoints]);

  // useEffect pour afficher toutes les géométries de tous les projets
  useEffect(() => {
    if (!map || !eventPerimeters) return;

    addProjectPerimeters({
      map,
      eventPerimeters,
      selectedEventId,
      searchParams,
      navigate,
    });
  }, [map, eventPerimeters, selectedEventId, searchParams.get("mode")]);

  // useEffect pour recentrer sur un POI spécifique (après ajout d'équipement par exemple)
  useEffect(() => {
    if (!map) return;

    const poiLat = searchParams.get("poiLat");
    const poiLon = searchParams.get("poiLon");

    if (poiLat && poiLon) {
      const lat = parseFloat(poiLat);
      const lon = parseFloat(poiLon);

      if (!isNaN(lat) && !isNaN(lon)) {
        setTimeout(() => {
          map.setView([lat, lon], 18, { animate: true });
        }, 100);
      }
    }
  }, [map, searchParams.get("poiLat"), searchParams.get("poiLon")]);

  // useEffect pour afficher les résultats de recherche avec épingles violettes
  useEffect(() => {
    if (!map || !searchResults || searchResults.length === 0) return;

    async function addSearchMarkers() {
      const L = await import("leaflet");

      // Supprimer les anciens markers de recherche
      map.eachLayer((layer: any) => {
        if (layer.options?.className === "search-result-marker") {
          map.removeLayer(layer);
        }
      });

      // Type guard: searchResults is guaranteed to exist here
      if (!searchResults) return;

      try {
        const results = searchResults;

        // Créer l'icône violette en forme d'épingle (design original)
        const purpleIcon = new L.Icon({
          iconUrl: `data:image/svg+xml;base64,${btoa(`
                        <svg width="35" height="57" viewBox="0 0 35 57" xmlns="http://www.w3.org/2000/svg">
                            <path d="M17.5 0C7.8 0 0 7.8 0 17.5c0 9.6 17.5 39.5 17.5 39.5s17.5-29.9 17.5-39.5C35 7.8 27.2 0 17.5 0z" fill="#8A33A6"/>
                            <circle cx="17.5" cy="17.5" r="7" fill="white"/>
                        </svg>
                    `)}`,
          shadowUrl: `data:image/svg+xml;base64,${btoa(`
                        <svg width="50" height="50" viewBox="0 0 50 50" xmlns="http://www.w3.org/2000/svg">
                            <ellipse cx="25" cy="45" rx="15" ry="5" fill="rgba(0,0,0,0.3)"/>
                        </svg>
                    `)}`,
          iconSize: [35, 57],
          iconAnchor: [17, 57],
          popupAnchor: [1, -57],
          shadowSize: [50, 50],
          shadowAnchor: [25, 50],
        });

        results.forEach((result, index: number) => {
          // Marqueur temporaire violet pour le résultat
          const marker = L.marker([result.lat, result.lon], {
            icon: purpleIcon,
          } as any).addTo(map);

          // Stocker la classe comme propriété custom
          (marker.options as any).className = "search-result-marker";

          // Popup avec emoji + pour ajouter comme POI (design original)
          let popupContent = `<strong>${result.name}</strong>`;
          if (result.address) {
            popupContent += `<br>${result.address}`;
          }
          popupContent += `<br><div style="text-align: center; font-size: 24px; cursor: pointer; margin-top: 8px;" title="Ajouter comme point à sécuriser">➕</div>`;

          marker.bindPopup(popupContent);

          // Ajouter un événement au clic sur le bouton +
          marker.on("popupopen", () => {
            const popupElement = marker.getPopup()?.getElement();
            if (popupElement) {
              const button = popupElement.querySelector(
                'div[title="Ajouter comme point à sécuriser"]',
              );
              if (button) {
                (button as HTMLElement).onclick = (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  const currentParams = new URLSearchParams(
                    window.location.search,
                  );
                  currentParams.set("lat", result.lat.toString());
                  currentParams.set("lon", result.lon.toString());

                  navigate(`/map/poi/new?${currentParams.toString()}`);
                };
              }
            }
          });

          if (index === 0) marker.openPopup();
        });
      } catch (e) {
        console.error("Erreur parsing search results:", e);
      }
    }

    addSearchMarkers();
  }, [map, searchResults, navigate]);

  const mode = searchParams.get("mode");
  const showPlacementMessage = mode === "equipmentPlacement";
  const placementMessage = getPlacementMessage(equipmentPoints.length);

  // Gestionnaire pour la mise à jour d'équipement après drag & drop
  const handleEquipmentUpdate = (equipmentId: number, data: { lat?: number; lon?: number; geometry?: any }) => {
    const formData = new FormData();
    formData.append("intent", "update-equipment");
    formData.append("equipmentId", equipmentId.toString());
    
    if (data.lat !== undefined) formData.append("lat", data.lat.toString());
    if (data.lon !== undefined) formData.append("lon", data.lon.toString());
    if (data.geometry !== undefined) formData.append("geometry", JSON.stringify(data.geometry));

    submit(formData, { method: "post", action: "/map" });
  };

  return (
    <>
      <div
        id="map"
        style={{
          height: "100%",
          width: "100%",
          position: "relative",
          zIndex: 1,
        }}
      />
      {showPlacementMessage && (
        <div
          style={{
            position: "absolute",
            top: "20px",
            left: "50%",
            transform: "translateX(-50%)",
            backgroundColor: "rgba(138, 51, 166, 0.95)",
            color: "white",
            padding: "15px 25px",
            borderRadius: "8px",
            fontWeight: "bold",
            fontSize: "16px",
            zIndex: 1000,
            boxShadow: "0 4px 6px rgba(0,0,0,0.3)",
            pointerEvents: "none",
          }}
        >
          {placementMessage}
        </div>
      )}
      {showPlacementMessage && equipmentPoints.length >= 2 && (
        <div
          style={{
            position: "absolute",
            bottom: "80px",
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            gap: "12px",
            zIndex: 1000,
          }}
        >
          <button
            onClick={handleCancelEquipment}
            style={{
              padding: "12px 24px",
              backgroundColor: "#dc3545",
              color: "white",
              border: "none",
              borderRadius: "6px",
              fontSize: "15px",
              fontWeight: "bold",
              cursor: "pointer",
              boxShadow: "0 4px 6px rgba(0,0,0,0.3)",
              transition: "background 0.2s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#c82333")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#dc3545")}
          >
            ❌ Annuler
          </button>
          <button
            onClick={handleFinalizeEquipment}
            style={{
              padding: "12px 24px",
              backgroundColor: "#28a745",
              color: "white",
              border: "none",
              borderRadius: "6px",
              fontSize: "15px",
              fontWeight: "bold",
              cursor: "pointer",
              boxShadow: "0 4px 6px rgba(0,0,0,0.3)",
              transition: "background 0.2s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#218838")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#28a745")}
          >
            ✓ Terminer ({equipmentPoints.length} points)
          </button>
        </div>
      )}

      {equipmentToDelete && (
        <EquipmentDeleteModal
          equipment={equipmentToDelete}
          equipmentType={frontendTypes.find(t => t.backendId === equipmentToDelete.typeId)}
          poiName={pois.find(p => p.id === equipmentToDelete.poiId)?.name || "POI inconnu"}
          onClose={() => setEquipmentToDelete(null)}
        />
      )}
    </>
  );
}
