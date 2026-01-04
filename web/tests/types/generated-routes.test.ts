import { describe, it, expect } from "vitest";
import type { Route as RootRoute } from "~/.react-router/types/app/+types/root";
import type { Route as HomeRoute } from "~/.react-router/types/app/routes/+types/home";
import type { Route as MapRoute } from "~/.react-router/types/app/routes/+types/map";
import type { Route as StaffRoute } from "~/.react-router/types/app/routes/+types/staff";
import type { Route as ProjectSelectionRoute } from "~/.react-router/types/app/routes/+types/projectSelection";
import type { Route as SecurityCalendarRoute } from "~/.react-router/types/app/routes/+types/securityCalendar";
import type { Route as DataExportRoute } from "~/.react-router/types/app/routes/+types/dataExport";
import type { Route as DataTransferRoute } from "~/.react-router/types/app/routes/+types/dataTransfer";
import type { Route as NavigationRoute } from "~/.react-router/types/app/routes/+types/navigation";
import type { Route as EventsDetailsRoute } from "~/.react-router/types/app/routes/+types/eventsDetails.$eventId";
import type { Route as MapEventsNewRoute } from "~/.react-router/types/app/routes/+types/map.events.new";
import type { Route as MapEventsIdRoute } from "~/.react-router/types/app/routes/+types/map.events.$eventId";
import type { Route as MapPoiNewRoute } from "~/.react-router/types/app/routes/+types/map.poi.new";
import type { Route as MapPoiEquipmentRoute } from "~/.react-router/types/app/routes/+types/map.poi.$poiId.equipment";
import type { Route as ProjectSelectionEventsNewRoute } from "~/.react-router/types/app/routes/+types/projectSelection.events.new";
import type { Route as ProjectSelectionEventsEditRoute } from "~/.react-router/types/app/routes/+types/projectSelection.events.$eventId.edit";
import type { Route as StaffAddMemberRoute } from "~/.react-router/types/app/routes/+types/staffAddMemberToTeam.$teamId";

describe("React Router generated types", () => {
  it("should import root route types", () => {
    const typeExists: RootRoute.LinksFunction = () => [];
    expect(typeExists).toBeDefined();
  });

  it("should import home route types", () => {
    const typeCheck: HomeRoute.LoaderArgs = {} as any;
    expect(typeCheck).toBeDefined();
  });

  it("should import map route types", () => {
    const typeCheck: MapRoute.LoaderArgs = {} as any;
    expect(typeCheck).toBeDefined();
  });

  it("should import staff route types", () => {
    const typeCheck: StaffRoute.LoaderArgs = {} as any;
    expect(typeCheck).toBeDefined();
  });

  it("should import projectSelection route types", () => {
    const typeCheck: ProjectSelectionRoute.LoaderArgs = {} as any;
    expect(typeCheck).toBeDefined();
  });

  it("should import securityCalendar route types", () => {
    const typeCheck: SecurityCalendarRoute.LoaderArgs = {} as any;
    expect(typeCheck).toBeDefined();
  });

  it("should import dataExport route types", () => {
    const typeCheck: DataExportRoute.LoaderArgs = {} as any;
    expect(typeCheck).toBeDefined();
  });

  it("should import dataTransfer route types", () => {
    const typeCheck: DataTransferRoute.LoaderArgs = {} as any;
    expect(typeCheck).toBeDefined();
  });

  it("should import navigation route types", () => {
    const typeCheck: NavigationRoute.ComponentProps = {} as any;
    expect(typeCheck).toBeDefined();
  });

  it("should import eventsDetails route types", () => {
    const typeCheck: EventsDetailsRoute.LoaderArgs = {} as any;
    expect(typeCheck).toBeDefined();
  });

  it("should import map.events.new route types", () => {
    const typeCheck: MapEventsNewRoute.ActionArgs = {} as any;
    expect(typeCheck).toBeDefined();
  });

  it("should import map.events.$eventId route types", () => {
    const typeCheck: MapEventsIdRoute.ActionArgs = {} as any;
    expect(typeCheck).toBeDefined();
  });

  it("should import map.poi.new route types", () => {
    const typeCheck: MapPoiNewRoute.ActionArgs = {} as any;
    expect(typeCheck).toBeDefined();
  });

  it("should import map.poi.$poiId.equipment route types", () => {
    const typeCheck: MapPoiEquipmentRoute.ActionArgs = {} as any;
    expect(typeCheck).toBeDefined();
  });

  it("should import projectSelection.events.new route types", () => {
    const typeCheck: ProjectSelectionEventsNewRoute.ActionArgs = {} as any;
    expect(typeCheck).toBeDefined();
  });

  it("should import projectSelection.events.$eventId.edit route types", () => {
    const typeCheck: ProjectSelectionEventsEditRoute.ActionArgs = {} as any;
    expect(typeCheck).toBeDefined();
  });

  it("should import staffAddMemberToTeam.$teamId route types", () => {
    const typeCheck: StaffAddMemberRoute.ActionArgs = {} as any;
    expect(typeCheck).toBeDefined();
  });
});
