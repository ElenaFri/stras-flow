import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
    index("routes/home.tsx"),
    layout("routes/navigation.tsx", [
        route("map", "routes/map.tsx", [
            route("events/new", "routes/mapNewEvent.tsx"),
            route("events/:eventId/edit", "routes/mapEventEdit.tsx"),
            route("events/:eventId", "routes/mapEvent.tsx"),
            route("poi/new", "routes/mapPoiNew.tsx"),
            route("poi/:poiId/equipment", "routes/mapPoiEquipment.tsx")
        ]),
        route("eventsDetails/:eventId", "routes/eventsDetails.$eventId.tsx"),
        route("staff", "routes/staff.tsx", [
            route("addMemberToTeam/:teamId", "routes/staffAddMemberToTeam.$teamId.tsx")
        ]),
        route("securityCalendar", "routes/securityCalendar.tsx"),
        route("dataTransfer", "routes/dataTransfer.tsx"),
    ]),
] satisfies RouteConfig;
