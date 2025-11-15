declare module "osmtogeojson" {
    import type { FeatureCollection, Geometry, GeoJsonProperties } from "geojson";

    function osmtogeojson(xml: Document): FeatureCollection<Geometry, GeoJsonProperties>;
    export = osmtogeojson;
}