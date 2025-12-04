import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
    index("routes/home.tsx"),
    route("map", "routes/map.tsx", [
        route("events/new", "routes/mapNewEvent.tsx"),
        route("events/:eventId", "routes/mapEvent.tsx"),
        route("poi/new", "routes/mapPoiNew.tsx"),
        route("poi/:poiId/equipment", "routes/mapPoiEquipment.tsx")
    ]),
    route("staff", "routes/staff.tsx"),
    route("security-calendar", "routes/securityCalendar.tsx"),
    route("data-transfer", "routes/dataTransfer.tsx"),
] satisfies RouteConfig;
