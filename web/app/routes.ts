import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
    index("routes/home.tsx"),
    route("map", "routes/map.tsx", [
        route("events/new", "routes/mapNewEvent.tsx"),
        route("events/:eventId", "routes/mapEvent.tsx")
    ])
] satisfies RouteConfig;
