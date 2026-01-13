import {
  type RouteConfig,
  index,
  route,
  layout,
} from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("projectSelection", "routes/projectSelection.tsx", [
    route("events/new", "routes/projectSelection.events.new.tsx"),
    route(
      "events/:eventId/edit",
      "routes/projectSelection.events.$eventId.edit.tsx",
    ),
  ]),
  layout("routes/navigation.tsx", [
    route("map", "routes/map.tsx", [
      route("events/new", "routes/map.events.new.tsx"),
      route("events/:eventId", "routes/map.events.$eventId.tsx"),
      route("events/:eventId/edit", "routes/map.events.$eventId.edit.tsx"),
      route("poi/new", "routes/map.poi.new.tsx"),
      route("poi/:poiId/equipment", "routes/map.poi.$poiId.equipment.tsx"),
      route("attention-point/new", "routes/map.attention-point.new.tsx"),
    ]),
    route("eventsDetails/:eventId", "routes/eventsDetails.$eventId.tsx"),
    route("staff", "routes/staff.tsx", [
      route(
        "addMemberToTeam/:teamId",
        "routes/staffAddMemberToTeam.$teamId.tsx",
      ),
    ]),
    route("securityCalendar", "routes/securityCalendar.tsx"),
    route("dataTransfer", "routes/dataTransfer.tsx"),
    route("dataExport", "routes/dataExport.tsx"),
  ]),
] satisfies RouteConfig;