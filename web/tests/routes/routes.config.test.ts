import { describe, it, expect } from "vitest";
import routes from "~/routes";

describe("routes configuration", () => {
  it("should export route configuration", () => {
    expect(routes).toBeDefined();
    expect(Array.isArray(routes)).toBe(true);
  });

  it("should have home route as index", () => {
    const homeRoute = routes[0];
    expect(homeRoute).toBeDefined();
    expect(homeRoute.file).toContain("home.tsx");
  });

  it("should have projectSelection route", () => {
    const projectSelectionRoute = routes.find((r: any) => r.path === "projectSelection");
    expect(projectSelectionRoute).toBeDefined();
    expect(projectSelectionRoute?.file).toContain("projectSelection.tsx");
  });

  it("should have nested routes in projectSelection", () => {
    const projectSelectionRoute = routes.find((r: any) => r.path === "projectSelection");
    expect(projectSelectionRoute?.children).toBeDefined();
    expect(projectSelectionRoute?.children?.length).toBeGreaterThan(0);
  });

  it("should have navigation layout with map route", () => {
    const navigationLayout = routes.find((r: any) => r.file?.includes("navigation.tsx"));
    expect(navigationLayout).toBeDefined();
    expect(navigationLayout?.children).toBeDefined();
    
    const mapRoute = navigationLayout?.children?.find((r: any) => r.path === "map");
    expect(mapRoute).toBeDefined();
  });

  it("should have map child routes", () => {
    const navigationLayout = routes.find((r: any) => r.file?.includes("navigation.tsx"));
    const mapRoute = navigationLayout?.children?.find((r: any) => r.path === "map");
    
    expect(mapRoute?.children).toBeDefined();
    expect(mapRoute?.children?.length).toBeGreaterThan(0);
  });

  it("should have staff route", () => {
    const navigationLayout = routes.find((r: any) => r.file?.includes("navigation.tsx"));
    const staffRoute = navigationLayout?.children?.find((r: any) => r.path === "staff");
    
    expect(staffRoute).toBeDefined();
    expect(staffRoute?.file).toContain("staff.tsx");
  });

  it("should have securityCalendar route", () => {
    const navigationLayout = routes.find((r: any) => r.file?.includes("navigation.tsx"));
    const calendarRoute = navigationLayout?.children?.find((r: any) => r.path === "securityCalendar");
    
    expect(calendarRoute).toBeDefined();
  });

  it("should have dataTransfer and dataExport routes", () => {
    const navigationLayout = routes.find((r: any) => r.file?.includes("navigation.tsx"));
    const dataTransferRoute = navigationLayout?.children?.find((r: any) => r.path === "dataTransfer");
    const dataExportRoute = navigationLayout?.children?.find((r: any) => r.path === "dataExport");
    
    expect(dataTransferRoute).toBeDefined();
    expect(dataExportRoute).toBeDefined();
  });

  it("should have eventsDetails route with dynamic eventId", () => {
    const navigationLayout = routes.find((r: any) => r.file?.includes("navigation.tsx"));
    const eventsDetailsRoute = navigationLayout?.children?.find(
      (r: any) => r.path === "eventsDetails/:eventId"
    );
    
    expect(eventsDetailsRoute).toBeDefined();
  });
});
