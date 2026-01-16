// Utilitaires pour charger et parser les données OSM

interface OSMFeature {
  type: "Feature";
  geometry: {
    type: "Point" | "LineString";
    coordinates: [number, number] | [number, number][];
  };
  properties: Record<string, string>;
}

interface OSMGeoJSON {
  type: "FeatureCollection";
  features: OSMFeature[];
}

/**
 * Charger les données OSM depuis /map.osm et les convertir en GeoJSON
 */
export async function loadOSMData(): Promise<OSMGeoJSON> {
  const response = await fetch("/map.osm");
  const osmXml = await response.text();

  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(osmXml, "text/xml");

  const features: OSMFeature[] = [];

  // Extraire les nodes avec des noms (POIs, adresses, etc)
  const nodes = xmlDoc.querySelectorAll("node");
  nodes.forEach((node) => {
    const nameTag = node.querySelector('tag[k="name"]');
    const addrHouseNumberTag = node.querySelector(
      'tag[k="addr:housenumber"]',
    );
    const addrStreetTag = node.querySelector('tag[k="addr:street"]');

    // Inclure les nodes avec nom OU avec adresse
    if (nameTag || addrHouseNumberTag || addrStreetTag) {
      const lat = parseFloat(node.getAttribute("lat") || "0");
      const lon = parseFloat(node.getAttribute("lon") || "0");

      // Extraire tous les tags pertinents
      const properties: Record<string, string> = {};
      const tags = node.querySelectorAll("tag");
      tags.forEach((tag) => {
        const k = tag.getAttribute("k");
        const v = tag.getAttribute("v");
        if (k && v) {
          properties[k] = v;
        }
      });

      features.push({
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [lon, lat],
        },
        properties,
      });
    }
  });

  // Extraire les ways avec des noms (rues, bâtiments, etc)
  const ways = xmlDoc.querySelectorAll("way");
  ways.forEach((way) => {
    const nameTag = way.querySelector('tag[k="name"]');
    if (nameTag) {
      const nds = way.querySelectorAll("nd");
      if (nds.length > 0) {
        const coords: [number, number][] = [];
        nds.forEach((nd) => {
          const ref = nd.getAttribute("ref");
          const refNode = xmlDoc.querySelector(`node[id="${ref}"]`);
          if (refNode) {
            const lat = parseFloat(refNode.getAttribute("lat") || "0");
            const lon = parseFloat(refNode.getAttribute("lon") || "0");
            coords.push([lon, lat]);
          }
        });

        if (coords.length > 0) {
          // Extraire tous les tags du way
          const properties: Record<string, string> = {};
          const tags = way.querySelectorAll("tag");
          tags.forEach((tag) => {
            const k = tag.getAttribute("k");
            const v = tag.getAttribute("v");
            if (k && v) {
              properties[k] = v;
            }
          });

          features.push({
            type: "Feature",
            geometry: {
              type: "LineString",
              coordinates: coords,
            },
            properties,
          });
        }
      }
    }
  });

  return {
    type: "FeatureCollection",
    features,
  };
}
