import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
    index("routes/home.tsx"),
    route("map", "routes/map.tsx", [
        route("POIModal", "routes/POIModal.tsx"),
    ])
] satisfies RouteConfig;
