import { useEffect, useState } from "react";
import { useNavigate, useRevalidator } from "react-router";
import type { POI, BackendEquipment, FrontendEquipmentType } from "./types";
import type { SearchResult } from "./utils/searchHelpers";
import { initializeMap } from "./utils/mapInit";
import { loadOSMData } from "./utils/osmLoader";
import {
  addPOIMarkers,
  addEquipmentMarkers,
  setupEquipmentVisibility,
  clearMarkers,
} from "./utils/markerManager";
import { addProjectPerimeters } from "./utils/perimeterManager";
import { createMapClickHandler } from "./handlers/mapClickHandlers";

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
}: MapClientProps) {
  const [map, setMap] = useState<any>(null);
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  
  // Utiliser searchParams des props ou créer un objet vide
  const searchParams = searchParamsFromParent || new URLSearchParams();

  useEffect(() => {
    let mounted = true;
    let mapInstance: any = null;

    async function initLeaflet() {
      if (!mounted) return;

      mapInstance = await initializeMap();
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
  useEffect(() => {
    if (!map) return;

    const lat = searchParams.get("lat");
    const lon = searchParams.get("lon");
    const zoom = searchParams.get("zoom");

    // MapClient: Paramètres URL détectés

    if (lat && lon) {
      const latNum = parseFloat(lat);
      const lonNum = parseFloat(lon);
      const zoomNum = zoom ? parseInt(zoom, 10) : 18;

      if (!isNaN(latNum) && !isNaN(lonNum)) {
        // MapClient: Centrage carte sur: latNum, lonNum, zoomNum
        map.setView([latNum, lonNum], zoomNum);
      } else {
        // MapClient: Coordonnées invalides
      }
    }
  }, [map, searchParams]);

  // useEffect supprimé : pas de recentrage automatique

  // useEffect pour gérer les clics sur la carte (réactif aux searchParams)
  useEffect(() => {
    if (!map) return;

    const handleMapClick = createMapClickHandler({
      searchParams,
      selectedEventId,
      eventPerimeters,
      navigate,
      revalidate: () => revalidator.revalidate(),
    });

    map.on("click", handleMapClick);

    return () => {
      map.off("click", handleMapClick);
    };
  }, [map, searchParams, navigate, selectedEventId, eventPerimeters, revalidator]);

  // useEffect séparé pour ajouter POIs et équipements quand les données changent
  useEffect(() => {
    if (!map) return;

    let cleanupVisibility: (() => void) | undefined;

    async function updateMarkers() {
      // Supprimer tous les markers existants
      await clearMarkers(map);

      // Ajouter POIs
      await addPOIMarkers({
        map,
        pois,
        equipments,
        searchParams,
        navigate,
      });

      // Ajouter équipements
      const equipmentMarkers = await addEquipmentMarkers({
        map,
        equipments,
        frontendTypes,
        pois,
      });

      // Gérer la visibilité des équipements selon le zoom
      cleanupVisibility = setupEquipmentVisibility(map, equipmentMarkers);
    }

    updateMarkers();

    return () => {
      if (cleanupVisibility) {
        cleanupVisibility();
      }
    };
  }, [map, pois, equipments, frontendTypes, searchParams, selectedEventId, navigate]);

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
          📍 Cliquez sur la carte pour placer l'équipement
        </div>
      )}
    </>
  );
}
