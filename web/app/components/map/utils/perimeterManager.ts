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

  const allBounds: any[] = [];
  const mode = searchParams.get("mode");
  const isPlacementMode =
    mode === "placement" || mode === "equipmentPlacement";

  eventPerimeters.forEach((perimeter: any) => {
    if (perimeter && perimeter.coordinates && perimeter.coordinates.type) {
      const isSelected = selectedEventId === perimeter.eventId;
      const zoneColor = perimeter.color || "#58A84C";

      const perimeterLayer = L.geoJSON(perimeter.coordinates, {
        style: {
          color: zoneColor,
          weight: isSelected ? 4 : 2,
          opacity: isSelected ? 1 : 0.6,
          fillColor: zoneColor,
          fillOpacity: isSelected ? 0.3 : 0.15,
          className: "project-geometry",
        } as any,
        interactive: !isPlacementMode,
      }).addTo(map);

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

      const bounds = perimeterLayer.getBounds();
      if (bounds.isValid()) {
        allBounds.push(bounds);
      }
    }
  });

  // Zoomer sur le projet sélectionné UNIQUEMENT au chargement initial
  if (selectedEventId && allBounds.length > 0) {
    const combinedBounds = allBounds.reduce((acc, bounds) => {
      return acc ? acc.extend(bounds) : bounds;
    });

    if (combinedBounds && combinedBounds.isValid()) {
      map.fitBounds(combinedBounds, { padding: [50, 50] });
    }
  }
}
