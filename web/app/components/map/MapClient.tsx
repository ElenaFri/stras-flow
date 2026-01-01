import { useEffect, useState, useRef } from "react";
import { useNavigate, useRevalidator, Form, useSubmit } from "react-router";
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
import { isPointInGeometries } from "./utils/geometry";
import { checkBuildingCollision } from "./utils/buildingCollision";
import { rotatePolyline, generateHorizontalPolyline } from "./utils/geometryRotation";
import { EquipmentRotationControl } from "./EquipmentRotationControl";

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
  const [firstEquipmentPoint, setFirstEquipmentPoint] = useState<{lat: number, lon: number} | null>(null);
  const [selectedEquipment, setSelectedEquipment] = useState<BackendEquipment | null>(null);
  const [rotationAngle, setRotationAngle] = useState<number>(0);
  const [previewPolyline, setPreviewPolyline] = useState<any>(null);
  const navigate = useNavigate();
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
    if (!map || !urlLat || !urlLon) return;

    const latNum = parseFloat(urlLat);
    const lonNum = parseFloat(urlLon);
    const zoomNum = urlZoom ? parseInt(urlZoom, 10) : 18;

    if (!isNaN(latNum) && !isNaN(lonNum)) {
      map.setView([latNum, lonNum], zoomNum);
    }
  }, [map, urlLat, urlLon, urlZoom]);

  // useEffect supprimé : pas de recentrage automatique

  // useEffect pour gérer les clics sur la carte (réactif aux searchParams)
  useEffect(() => {
    if (!map) return;

    const handleMapClick = async (e: any) => {
      // Ignorer les clics sur les polylignes et autres éléments interactifs
      if (e.originalEvent && e.originalEvent.target && 
          e.originalEvent.target.classList && 
          (e.originalEvent.target.classList.contains('leaflet-interactive') ||
           e.originalEvent.target.tagName === 'path')) {
        return;
      }

      const mode = searchParams.get("mode");

      // Mode placement équipement
      if (mode === "equipmentPlacement") {
        if (!firstEquipmentPoint) {
          // Premier clic : enregistrer le point de départ
          setFirstEquipmentPoint({ lat: e.latlng.lat, lon: e.latlng.lng });
          
          // Afficher un marqueur temporaire
          const L = await import("leaflet");
          map.eachLayer((layer: any) => {
            if (layer.options?.className === "temp-equipment-marker") {
              map.removeLayer(layer);
            }
          });
          
          const tempMarker = L.marker([e.latlng.lat, e.latlng.lng], {
            icon: L.divIcon({
              className: "temp-equipment-marker",
              html: `<div style="background: #8A33A6; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 8px rgba(138,51,166,0.6);"></div>`,
              iconSize: [16, 16],
              iconAnchor: [8, 8],
            }),
          } as any).addTo(map);
          
          (tempMarker.options as any).className = "temp-equipment-marker";
          return;
        }

        // Deuxième clic : vérifier collision et soumettre via Form
        const geometry = {
          type: "LineString",
          coordinates: [
            [firstEquipmentPoint.lon, firstEquipmentPoint.lat],
            [e.latlng.lng, e.latlng.lat],
          ],
        };

        // Vérifier les collisions avec les bâtiments
        const collisionCheck = await checkBuildingCollision(
          geometry.coordinates as [number, number][],
          _osmFeatures
        );

        if (collisionCheck.hasCollision) {
          const buildingList = collisionCheck.buildingNames.slice(0, 3).join(", ");
          const more = collisionCheck.buildingNames.length > 3 
            ? ` et ${collisionCheck.buildingNames.length - 3} autre(s)`
            : "";
          
          const confirmed = confirm(
            `⚠️ Attention : L'équipement traverse ${collisionCheck.buildingNames.length} bâtiment(s): ${buildingList}${more}.\n\nVoulez-vous placer l'équipement malgré tout ?`
          );
          
          if (!confirmed) {
            // Annuler : supprimer le marqueur et réinitialiser
            setFirstEquipmentPoint(null);
            const L = await import("leaflet");
            map.eachLayer((layer: any) => {
              if (layer.options?.className === "temp-equipment-marker") {
                map.removeLayer(layer);
              }
            });
            return;
          }
        }

        // Soumettre via React Router Form
        const formData = new FormData();
        formData.append("intent", "place-equipment");
        formData.append("typeId", searchParams.get("eqType") || "");
        formData.append("poiId", searchParams.get("poiId") || "");
        formData.append("elements", searchParams.get("eqElements") || "");
        formData.append("elementLength", searchParams.get("eqLength") || "");
        formData.append("lat", e.latlng.lat.toString());
        formData.append("lon", e.latlng.lng.toString());
        formData.append("geometry", JSON.stringify(geometry));

        // Nettoyer le marqueur temporaire
        const L = await import("leaflet");
        map.eachLayer((layer: any) => {
          if (layer.options?.className === "temp-equipment-marker") {
            map.removeLayer(layer);
          }
        });
        
        setFirstEquipmentPoint(null);
        submit(formData, { method: "post", action: "/map" });
        return;
      }

      // Mode placement POI
      if (mode === "placement") {
        const clickedPoint: [number, number] = [e.latlng.lng, e.latlng.lat];

        if (!selectedEventId) {
          alert("Veuillez sélectionner un projet avant de placer un point d'intérêt.");
          return;
        }

        if (!eventPerimeters || eventPerimeters.length === 0) {
          alert("Le projet sélectionné n'a pas de périmètre défini.");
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
    };

    map.on("click", handleMapClick);

    return () => {
      map.off("click", handleMapClick);
    };
  }, [map, searchParams, navigate, selectedEventId, eventPerimeters, _osmFeatures, firstEquipmentPoint, submit]);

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

      // Gestionnaire de sélection d'équipement
      const handleEquipmentSelect = (equipment: BackendEquipment) => {
        // Vérifier si l'équipement a une géométrie polyligne
        if (
          equipment.geometry?.type === "LineString" && 
          equipment.geometry.coordinates.length >= 2
        ) {
          setSelectedEquipment(equipment);
          setRotationAngle(0);
        } else if (equipment.elementLength) {
          // L'équipement a une polyligne générée automatiquement
          setSelectedEquipment(equipment);
          setRotationAngle(0);
        } else {
          alert("Cet équipement n'a pas de polyligne et ne peut pas être pivoté.");
        }
      };

      // Ajouter équipements avec gestion de sélection
      const equipmentMarkers = await addEquipmentMarkers({
        map,
        equipments,
        frontendTypes,
        pois,
        onEquipmentSelect: handleEquipmentSelect,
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

  // useEffect pour prévisualiser la rotation en temps réel
  useEffect(() => {
    if (!map || !selectedEquipment || rotationAngle === 0) {
      // Nettoyer la prévisualisation
      if (previewPolyline) {
        map.removeLayer(previewPolyline);
        setPreviewPolyline(null);
      }
      return;
    }

    async function updatePreview() {
      // selectedEquipment ne peut pas être null ici grâce à la vérification ci-dessus
      if (!selectedEquipment) return;
      
      const L = await import("leaflet");

      // Déterminer les coordonnées originales
      let originalCoords: [number, number][] = [];
      
      if (
        selectedEquipment.geometry?.type === "LineString" && 
        selectedEquipment.geometry.coordinates.length >= 2
      ) {
        originalCoords = selectedEquipment.geometry.coordinates;
      } else if (selectedEquipment.elementLength) {
        // Générer la polyligne avec des distances géographiques réelles
        const totalLengthMeters = selectedEquipment.elements * selectedEquipment.elementLength;
        originalCoords = generateHorizontalPolyline(
          [selectedEquipment.lon, selectedEquipment.lat],
          totalLengthMeters,
          selectedEquipment.elements
        );
      }

      if (originalCoords.length < 2) return;

      // Appliquer la rotation
      const rotatedCoords = rotatePolyline(originalCoords, rotationAngle);
      
      // Convertir en [lat, lon] pour Leaflet
      const latLngs = rotatedCoords.map(([lon, lat]) => [lat, lon] as [number, number]);

      // Supprimer l'ancienne prévisualisation
      if (previewPolyline) {
        map.removeLayer(previewPolyline);
      }

      // Créer une nouvelle polyligne de prévisualisation (en orange semi-transparent)
      const newPreview = L.polyline(latLngs, {
        color: "#FF6B35",
        weight: 5,
        opacity: 0.7,
        dashArray: "10, 5",
      }).addTo(map);

      setPreviewPolyline(newPreview);
    }

    updatePreview();

    return () => {
      if (previewPolyline) {
        map.removeLayer(previewPolyline);
      }
    };
  }, [map, selectedEquipment, rotationAngle]);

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
  const placementMessage = firstEquipmentPoint 
    ? "📍 Cliquez sur le point d'arrivée de l'équipement"
    : "📍 Cliquez sur le point de départ de l'équipement";

  // Gestionnaires pour le contrôle de rotation
  const handleRotate = (angle: number) => {
    setRotationAngle(angle);
  };

  const handleSaveRotation = async () => {
    if (!selectedEquipment) return;

    // Déterminer les coordonnées originales
    let originalCoords: [number, number][] = [];
    
    if (
      selectedEquipment.geometry?.type === "LineString" && 
      selectedEquipment.geometry.coordinates.length >= 2
    ) {
      originalCoords = selectedEquipment.geometry.coordinates;
    } else if (selectedEquipment.elementLength) {
      // Générer la polyligne avec des distances géographiques réelles
      const totalLengthMeters = selectedEquipment.elements * selectedEquipment.elementLength;
      originalCoords = generateHorizontalPolyline(
        [selectedEquipment.lon, selectedEquipment.lat],
        totalLengthMeters,
        selectedEquipment.elements
      );
    }

    if (originalCoords.length < 2) return;

    // Appliquer la rotation
    const rotatedCoords = rotatePolyline(originalCoords, rotationAngle);

    // Créer la géométrie mise à jour
    const updatedGeometry = {
      type: "LineString" as const,
      coordinates: rotatedCoords,
    };

    // Soumettre via Form
    const formData = new FormData();
    formData.append("intent", "rotate-equipment");
    formData.append("equipmentId", selectedEquipment.id.toString());
    formData.append("geometry", JSON.stringify(updatedGeometry));

    submit(formData, { method: "post", action: "/map" });

    // Réinitialiser l'état
    setSelectedEquipment(null);
    setRotationAngle(0);
    if (previewPolyline && map) {
      map.removeLayer(previewPolyline);
      setPreviewPolyline(null);
    }
  };

  const handleCancelRotation = () => {
    setSelectedEquipment(null);
    setRotationAngle(0);
    if (previewPolyline && map) {
      map.removeLayer(previewPolyline);
      setPreviewPolyline(null);
    }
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
      {selectedEquipment && (
        <EquipmentRotationControl
          equipment={selectedEquipment}
          onRotate={handleRotate}
          onSave={handleSaveRotation}
          onCancel={handleCancelRotation}
        />
      )}
    </>
  );
}
