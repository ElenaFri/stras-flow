export interface AddPerimetersOptions {
  map: any;
  eventPerimeters: Array<{
    coordinates?: any;
    eventId?: number;
    color?: string;
    name?: string;
  }>;
  selectedEventId?: number | null;
  searchParams: URLSearchParams;
  navigate: (path: string) => void;
}

/**
 * Ajoute les périmètres de projet à la carte
 */
export async function addProjectPerimeters({
  map,
  eventPerimeters,
  selectedEventId,
  searchParams,
  navigate,
}: AddPerimetersOptions): Promise<void> {
  const L = await import("leaflet");

  // Supprimer les anciennes géométries
  map.eachLayer((layer: any) => {
    if (layer.options?.className === "project-geometry") {
      map.removeLayer(layer);
    }
  });

  // Si pas de géométries à afficher, on s'arrête ici
  if (!eventPerimeters || eventPerimeters.length === 0) return;

  const mode = searchParams.get("mode");
  const isPlacementMode =
    mode === "placement" || mode === "equipmentPlacement";

  // Calculer les bounds des géométries
  let minLat = Infinity, maxLat = -Infinity;
  let minLon = Infinity, maxLon = -Infinity;

  eventPerimeters.forEach((perimeter: any) => {
    if (perimeter?.coordinates?.coordinates) {
      const coords = perimeter.coordinates.type === "LineString" 
        ? perimeter.coordinates.coordinates 
        : perimeter.coordinates.coordinates[0];
      
      coords.forEach((c: number[]) => {
        const [lon, lat] = c;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
        if (lon < minLon) minLon = lon;
        if (lon > maxLon) maxLon = lon;
      });
    }
  });

  // Si bounds valides, zoomer PUIS créer les layers
  if (minLat !== Infinity) {
    const bounds = L.latLngBounds([minLat, minLon], [maxLat, maxLon]);
    
    // Repositionnement synchrone sans animation
    map.fitBounds(bounds, { 
      padding: [50, 50],
      animate: false
    });
    
    // Création immédiate des layers
    createLayers();
  } else {
    createLayers();
  }

  function createLayers() {
    eventPerimeters.forEach((perimeter: any) => {
    if (perimeter && perimeter.coordinates && perimeter.coordinates.type) {
      const isSelected = selectedEventId === perimeter.eventId;
      const zoneColor = perimeter.color || "#58A84C";
      const isLineString = perimeter.coordinates.type === "LineString";

      let perimeterLayer;

      if (isLineString) {
        // LineString: convertir [lon, lat] -> [lat, lon]
        const coords = perimeter.coordinates.coordinates.map((c: number[]) => [c[1], c[0]]);
        perimeterLayer = L.polyline(coords, {
          color: zoneColor,
          weight: isSelected ? 4 : 3,
          opacity: isSelected ? 1 : 0.8,
        }).addTo(map);
      } else {
        // Polygon: convertir [lon, lat] -> [lat, lon]
        const coords = perimeter.coordinates.coordinates[0].map((c: number[]) => [c[1], c[0]]);
        perimeterLayer = L.polygon(coords, {
          color: zoneColor,
          weight: isSelected ? 4 : 3,
          opacity: isSelected ? 1 : 0.8,
          fillColor: zoneColor,
          fillOpacity: isSelected ? 0.4 : 0.25,
        }).addTo(map);
      }

      // Ajouter un tooltip avec le nom de la zone
      if (perimeter.name) {
        perimeterLayer.bindTooltip(perimeter.name, {
          permanent: false,
          direction: "center",
          className: "zone-tooltip",
        });
      }

      // Ajouter un clic sur le périmètre pour ouvrir la page de l'événement
      if (perimeter.eventId && !isPlacementMode) {
        perimeterLayer.on("click", (e: any) => {
          // Empêcher le clic de se propager à la carte
          if (e.originalEvent) {
            e.originalEvent.stopPropagation();
          }
          L.DomEvent.stopPropagation(e);
          // Rediriger vers la page de l'événement
          navigate(`/map/events/${perimeter.eventId}`);
        });

        // Changer le curseur au survol
        perimeterLayer.on("mouseover", function (e: any) {
          const layer = e.target;
          if (layer._path) {
            layer._path.style.cursor = "pointer";
          }
        });

        perimeterLayer.on("mouseout", function (e: any) {
          const layer = e.target;
          if (layer._path) {
            layer._path.style.cursor = "";
          }
        });
      }
    }
  });
  }
}