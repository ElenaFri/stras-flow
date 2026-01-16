// Utilitaires pour la manipulation des markers lors de l'export PDF

/**
 * Masquer les markers d'équipements
 */
export function hideEquipmentMarkers() {
  const equipmentMarkers = document.querySelectorAll(".equipment-marker");
  equipmentMarkers.forEach((marker) => {
    (marker as HTMLElement).style.display = "none";
  });
}

/**
 * Réafficher les markers d'équipements
 */
export function showEquipmentMarkers() {
  const equipmentMarkers = document.querySelectorAll(".equipment-marker");
  equipmentMarkers.forEach((marker) => {
    (marker as HTMLElement).style.display = "";
  });
}

/**
 * Masquer les labels de rues
 */
export function hideStreetLabels() {
  const streetLabels = document.querySelectorAll("svg text");
  streetLabels.forEach((label) => {
    (label as SVGElement).style.display = "none";
  });
}

/**
 * Réafficher les labels de rues
 */
export function showStreetLabels() {
  const streetLabels = document.querySelectorAll("svg text");
  streetLabels.forEach((label) => {
    (label as SVGElement).style.display = "";
  });
}

/**
 * Numéroter les POIs visibles sur la carte
 */
export function numberPOIMarkers(poiIds: number[]): void {
  const poiIdsToShow = new Set(poiIds);
  const poiMarkers = document.querySelectorAll(".poi-marker");
  let visiblePoiIndex = 0;

  poiMarkers.forEach((marker) => {
    const poiDiv = marker.querySelector("div[data-poi-id]") as HTMLElement;
    if (!poiDiv) return;

    const poiId = poiDiv.getAttribute("data-poi-id");
    const markerElement = marker as HTMLElement;

    if (poiId && poiIdsToShow.has(Number(poiId))) {
      visiblePoiIndex++;
      poiDiv.textContent = visiblePoiIndex.toString();
      poiDiv.style.display = "flex";
      poiDiv.style.alignItems = "center";
      poiDiv.style.justifyContent = "center";
      poiDiv.style.width = "30px";
      poiDiv.style.height = "30px";
      poiDiv.style.fontSize = "16px";
      poiDiv.style.fontWeight = "bold";
      poiDiv.style.color = "#fff";
      poiDiv.style.backgroundColor = "#2196F3";
      poiDiv.style.borderRadius = "50%";
      poiDiv.style.border = "3px solid #fff";
      poiDiv.style.boxShadow = "0 2px 6px rgba(0,0,0,0.3)";
      markerElement.style.display = "";
    } else {
      markerElement.style.display = "none";
    }
  });
}

/**
 * Réinitialiser l'affichage des POIs
 */
export function resetPOIMarkers(): void {
  const poiMarkers = document.querySelectorAll(".poi-marker");
  poiMarkers.forEach((marker) => {
    const markerElement = marker as HTMLElement;
    markerElement.style.display = "";

    const poiDiv = marker.querySelector("div[data-poi-id]") as HTMLElement;
    if (poiDiv) {
      poiDiv.textContent = "";
      poiDiv.style.display = "";
      poiDiv.style.alignItems = "";
      poiDiv.style.justifyContent = "";
      poiDiv.style.width = "";
      poiDiv.style.height = "";
      poiDiv.style.fontSize = "";
      poiDiv.style.fontWeight = "";
      poiDiv.style.color = "";
      poiDiv.style.backgroundColor = "";
      poiDiv.style.borderRadius = "";
      poiDiv.style.border = "";
      poiDiv.style.boxShadow = "";
    }
  });
}
