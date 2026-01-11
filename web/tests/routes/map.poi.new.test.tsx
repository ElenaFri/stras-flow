import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import POINewModal, { loader, action } from "~/routes/map.poi.new";

// Mock useNavigate, useSearchParams, useNavigation, useOutletContext
const mockNavigate = vi.fn();
const mockSearchParams = new URLSearchParams();
const mockNavigation = { state: "idle" };
const mockOutletContext = { osmFeatures: { features: [] } };

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useSearchParams: () => [mockSearchParams],
    useNavigation: () => mockNavigation,
    useOutletContext: () => mockOutletContext,
    Form: ({ children, ...props }: any) => <form {...props}>{children}</form>,
  };
});

// Mock API_BASE_URL
vi.mock("~/components/map/constants", () => ({
  API_BASE_URL: "http://localhost:3000",
}));

// Mock reverseGeocoding
vi.mock("~/components/map/utils/reverseGeocoding", () => ({
  findNearestAddress: vi.fn((lat, lon, features) => {
    if (features && features.length > 0) {
      return "123 Main Street, Strasbourg";
    }
    return "";
  }),
}));

describe("map.poi.new route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
    mockSearchParams.delete("lat");
    mockSearchParams.delete("lon");
    mockSearchParams.delete("eventId");
    mockNavigation.state = "idle";
  });

  describe("loader", () => {
    it("should return null", async () => {
      const request = new Request("http://localhost/map/poi/new");
      const result = await loader({ request, params: {}, context: {} } as any);
      expect(result).toBeNull();
    });
  });

  describe("action", () => {
    it("should create POI with all required fields", async () => {
      const formData = new URLSearchParams({
        intent: "create-poi",
        name: "Test POI",
        eventId: "1",
        lat: "48.5734",
        lon: "7.7521",
        address: "123 Main St",
        comment: "Test comment",
      });

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          geometries: [{ id: 10 }],
        }),
      });

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 123 }),
      });

      const request = new Request("http://localhost/map/poi/new?eventId=1", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData,
      });

      const result = await action({ request, params: {}, context: {} } as any);

      expect(global.fetch).toHaveBeenCalledWith("http://localhost:3000/events/1");
      expect(global.fetch).toHaveBeenCalledWith(
        "http://localhost:3000/points",
        expect.objectContaining({
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: expect.stringContaining('"name":"Test POI"'),
        })
      );

      expect(result).toHaveProperty("status", 302);
      expect(result?.headers.get("Location")).toContain("/map");
      expect(result?.headers.get("Location")).toContain("poiCreated=true");
    });

    it("should create POI without eventId", async () => {
      const formData = new URLSearchParams({
        intent: "create-poi",
        name: "Test POI",
        lat: "48.5734",
        lon: "7.7521",
      });

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 123 }),
      });

      const request = new Request("http://localhost/map/poi/new", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData,
      });

      const result = await action({ request, params: {}, context: {} } as any);

      expect(global.fetch).toHaveBeenCalledTimes(1);
      expect(global.fetch).toHaveBeenCalledWith(
        "http://localhost:3000/points",
        expect.objectContaining({
          method: "POST",
        })
      );
    });

    it("should throw error if name is missing", async () => {
      const formData = new URLSearchParams({
        intent: "create-poi",
        lat: "48.5734",
        lon: "7.7521",
      });

      const request = new Request("http://localhost/map/poi/new", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData,
      });

      await expect(action({ request, params: {}, context: {} } as any)).rejects.toThrow(
        "Nom, latitude et longitude sont requis"
      );
    });

    it("should throw error if lat is missing", async () => {
      const formData = new URLSearchParams({
        intent: "create-poi",
        name: "Test POI",
        lon: "7.7521",
      });

      const request = new Request("http://localhost/map/poi/new", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData,
      });

      await expect(action({ request, params: {}, context: {} } as any)).rejects.toThrow(
        "Nom, latitude et longitude sont requis"
      );
    });

    it("should throw error if lon is missing", async () => {
      const formData = new URLSearchParams({
        intent: "create-poi",
        name: "Test POI",
        lat: "48.5734",
      });

      const request = new Request("http://localhost/map/poi/new", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData,
      });

      await expect(action({ request, params: {}, context: {} } as any)).rejects.toThrow(
        "Nom, latitude et longitude sont requis"
      );
    });

    it("should throw error if eventId is invalid", async () => {
      const formData = new URLSearchParams({
        intent: "create-poi",
        name: "Test POI",
        eventId: "invalid",
        lat: "48.5734",
        lon: "7.7521",
      });

      const request = new Request("http://localhost/map/poi/new", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData,
      });

      await expect(action({ request, params: {}, context: {} } as any)).rejects.toThrow(
        "ID d'événement invalide"
      );
    });

    it("should throw error if API call fails", async () => {
      const formData = new URLSearchParams({
        intent: "create-poi",
        name: "Test POI",
        lat: "48.5734",
        lon: "7.7521",
      });

      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        text: async () => "Server error",
      });

      const request = new Request("http://localhost/map/poi/new", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData,
      });

      await expect(action({ request, params: {}, context: {} } as any)).rejects.toThrow(
        "Erreur lors de la création du point à sécuriser: Server error"
      );
    });

    it("should return null for non-create-poi intent", async () => {
      const formData = new URLSearchParams({
        intent: "other-action",
      });

      const request = new Request("http://localhost/map/poi/new", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData,
      });

      const result = await action({ request, params: {}, context: {} } as any);
      expect(result).toBeNull();
    });

    it("should preserve search params in redirect", async () => {
      const formData = new URLSearchParams({
        intent: "create-poi",
        name: "Test POI",
        lat: "48.5734",
        lon: "7.7521",
      });

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 123 }),
      });

      const request = new Request(
        "http://localhost/map/poi/new?eventId=1&otherParam=value&lat=48.5734&lon=7.7521&mode=create",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: formData,
        }
      );

      const result = await action({ request, params: {}, context: {} } as any);

      const location = result?.headers.get("Location");
      expect(location).toContain("eventId=1");
      expect(location).toContain("otherParam=value");
      expect(location).not.toContain("lat=");
      expect(location).not.toContain("lon=");
      expect(location).not.toContain("mode=");
      expect(location).toContain("poiCreated=true");
    });
  });

  describe("POINewModal component", () => {
    it("should render modal when lat and lon are provided", () => {
      mockSearchParams.set("lat", "48.5734");
      mockSearchParams.set("lon", "7.7521");

      render(<POINewModal />);

      expect(screen.getByText("Nouveau point à sécuriser")).toBeInTheDocument();
    });

    it("should not render if lat or lon is missing", () => {
      mockSearchParams.set("lat", "48.5734");
      mockSearchParams.delete("lon");

      const { container } = render(<POINewModal />);

      expect(container.firstChild).toBeNull();
    });

    it("should display detected address", () => {
      mockSearchParams.set("lat", "48.5734");
      mockSearchParams.set("lon", "7.7521");
      mockOutletContext.osmFeatures.features = [
        { properties: { address: "123 Main Street" } },
      ];

      render(<POINewModal />);

      const addressInput = screen.getByPlaceholderText("Adresse automatiquement détectée");
      expect(addressInput).toHaveValue("123 Main Street, Strasbourg");
    });

    it("should allow manual address override", () => {
      mockSearchParams.set("lat", "48.5734");
      mockSearchParams.set("lon", "7.7521");

      render(<POINewModal />);

      const addressInput = screen.getByPlaceholderText("Adresse automatiquement détectée");
      fireEvent.change(addressInput, { target: { value: "Custom Address" } });

      expect(addressInput).toHaveValue("Custom Address");
    });

    it("should update name field", () => {
      mockSearchParams.set("lat", "48.5734");
      mockSearchParams.set("lon", "7.7521");

      render(<POINewModal />);

      const nameInput = screen.getByPlaceholderText("Ex: Entrée principale");
      fireEvent.change(nameInput, { target: { value: "My POI" } });

      expect(nameInput).toHaveValue("My POI");
    });

    it("should update comment field", () => {
      mockSearchParams.set("lat", "48.5734");
      mockSearchParams.set("lon", "7.7521");

      render(<POINewModal />);

      const commentInput = screen.getByPlaceholderText("Ajoutez des détails...");
      fireEvent.change(commentInput, { target: { value: "Important note" } });

      expect(commentInput).toHaveValue("Important note");
    });

    it("should include eventId in hidden input when provided", () => {
      mockSearchParams.set("lat", "48.5734");
      mockSearchParams.set("lon", "7.7521");
      mockSearchParams.set("eventId", "5");

      const { container } = render(<POINewModal />);

      const eventIdInput = container.querySelector('input[name="eventId"]');
      expect(eventIdInput).toHaveValue("5");
    });

    it("should not include eventId input when not provided", () => {
      mockSearchParams.set("lat", "48.5734");
      mockSearchParams.set("lon", "7.7521");
      mockSearchParams.delete("eventId");

      const { container } = render(<POINewModal />);

      const eventIdInput = container.querySelector('input[name="eventId"]');
      expect(eventIdInput).toBeNull();
    });

    it("should disable submit button when name is empty", () => {
      mockSearchParams.set("lat", "48.5734");
      mockSearchParams.set("lon", "7.7521");

      render(<POINewModal />);

      const submitButton = screen.getByText("Créer");
      expect(submitButton).toBeDisabled();
    });

    it("should enable submit button when name is filled", () => {
      mockSearchParams.set("lat", "48.5734");
      mockSearchParams.set("lon", "7.7521");
      mockSearchParams.set("eventId", "1");

      render(<POINewModal />);

      const nameInput = screen.getByPlaceholderText("Ex: Entrée principale");
      fireEvent.change(nameInput, { target: { value: "Test POI" } });

      const submitButton = screen.getByText("Créer");
      expect(submitButton).not.toBeDisabled();
    });

    it("should render hidden inputs with correct values", () => {
      mockSearchParams.set("lat", "48.5734");
      mockSearchParams.set("lon", "7.7521");

      const { container } = render(<POINewModal />);

      const intentInput = container.querySelector('input[name="intent"]');
      const latInput = container.querySelector('input[name="lat"]');
      const lonInput = container.querySelector('input[name="lon"]');

      expect(intentInput).toHaveValue("create-poi");
      expect(latInput).toHaveValue("48.5734");
      expect(lonInput).toHaveValue("7.7521");
    });

    it("should call navigate when cancel is clicked", () => {
      mockSearchParams.set("lat", "48.5734");
      mockSearchParams.set("lon", "7.7521");
      mockSearchParams.set("eventId", "1");

      render(<POINewModal />);

      const cancelButton = screen.getByText("Annuler");
      fireEvent.click(cancelButton);

      expect(mockNavigate).toHaveBeenCalledWith(expect.stringContaining("/map"));
    });
  });
});
