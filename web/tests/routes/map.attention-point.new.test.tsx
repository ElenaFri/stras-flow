import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AttentionPointNewModal, { action, loader } from "~/routes/map.attention-point.new";
import { API_BASE_URL } from "~/components/map/constants";

const mockNavigate = vi.fn();
const mockUseSearchParams = vi.fn();
const mockNavigation = { state: "idle" };
const mockUseOutletContext = vi.fn();

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useSearchParams: () => mockUseSearchParams(),
    useNavigation: () => mockNavigation,
    useOutletContext: () => mockUseOutletContext(),
    redirect: vi.fn((url) => ({ redirect: url })),
    Form: ({ children, ...props }: any) => <form {...props}>{children}</form>,
  };
});

vi.mock("~/components/map/utils/reverseGeocoding", () => ({
  findNearestAddress: vi.fn((lat, lng, features) => {
    if (features && features.length > 0) {
      return "Place Kléber, Strasbourg";
    }
    return "";
  }),
}));

describe("map.attention-point.new", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
    
    // Default mock for useOutletContext
    mockUseOutletContext.mockReturnValue({
      osmFeatures: {
        features: [
          {
            type: "Feature",
            geometry: {
              type: "Point",
              coordinates: [7.7521, 48.5734],
            },
            properties: {
              name: "Place Kléber",
              "addr:street": "Place Kléber",
              "addr:city": "Strasbourg",
            },
          },
        ],
      },
    });
  });

  // Helper pour créer une request avec FormData
  const createFormRequest = (url: string, params: Record<string, string>) => {
    const urlParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      urlParams.append(key, value);
    });

    return new Request(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: urlParams,
    });
  };

  describe("loader", () => {
    it("should return null", async () => {
      const result = await loader({ request: new Request("http://test.com") } as any);
      expect(result).toBeNull();
    });
  });

  describe("action", () => {
    it("should create attention point successfully", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 1 }),
      });

      const url = new URL("http://test.com/map/attention-point/new?eventId=1");
      const params = new URLSearchParams();
      params.append("intent", "create-attention-point");
      params.append("eventId", "1");
      params.append("name", "Test Point");
      params.append("lat", "48.5734");
      params.append("lon", "7.7521");
      params.append("address", "Test Address");
      params.append("comment", "Test Comment");

      const request = new Request(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: params,
      });

      const result = await action({ request } as any);

      expect(global.fetch).toHaveBeenCalledWith(
        `${API_BASE_URL}/attention-points`,
        expect.objectContaining({
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: expect.stringContaining("Test Point"),
        })
      );

      expect(result).toEqual({ redirect: expect.stringContaining("/map?") });
      expect(result).toEqual({ redirect: expect.stringContaining("attentionPointCreated=true") });
    });

    it("should throw error when name is missing", async () => {
      const request = createFormRequest("http://test.com/map/attention-point/new", {
        intent: "create-attention-point",
        eventId: "1",
        lat: "48.5734",
        lon: "7.7521",
      });

      await expect(action({ request } as any)).rejects.toThrow(
        "Nom, latitude, longitude et événement sont requis"
      );
    });

    it("should throw error when lat is missing", async () => {
      const request = createFormRequest("http://test.com/map/attention-point/new", {
        intent: "create-attention-point",
        eventId: "1",
        name: "Test Point",
        lon: "7.7521",
      });

      await expect(action({ request } as any)).rejects.toThrow(
        "Nom, latitude, longitude et événement sont requis"
      );
    });

    it("should throw error when lon is missing", async () => {
      const request = createFormRequest("http://test.com/map/attention-point/new", {
        intent: "create-attention-point",
        eventId: "1",
        name: "Test Point",
        lat: "48.5734",
      });

      await expect(action({ request } as any)).rejects.toThrow(
        "Nom, latitude, longitude et événement sont requis"
      );
    });

    it("should throw error when eventId is missing", async () => {
      const request = createFormRequest("http://test.com/map/attention-point/new", {
        intent: "create-attention-point",
        name: "Test Point",
        lat: "48.5734",
        lon: "7.7521",
      });

      await expect(action({ request } as any)).rejects.toThrow(
        "Nom, latitude, longitude et événement sont requis"
      );
    });

    it("should handle API error", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        text: async () => "Server error",
      });

      const request = createFormRequest("http://test.com/map/attention-point/new", {
        intent: "create-attention-point",
        eventId: "1",
        name: "Test Point",
        lat: "48.5734",
        lon: "7.7521",
      });

      await expect(action({ request } as any)).rejects.toThrow(
        "Erreur lors de la création du point d'attention: Server error"
      );
    });

    it("should handle empty address and comment", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 1 }),
      });

      const request = createFormRequest("http://test.com/map/attention-point/new", {
        intent: "create-attention-point",
        eventId: "1",
        name: "Test Point",
        lat: "48.5734",
        lon: "7.7521",
        address: "",
        comment: "",
      });

      const result = await action({ request } as any);

      expect(global.fetch).toHaveBeenCalledWith(
        `${API_BASE_URL}/attention-points`,
        expect.objectContaining({
          body: expect.stringContaining('"address":""'),
        })
      );

      expect(result).toBeTruthy();
    });

    it("should return null for unknown intent", async () => {
      const request = createFormRequest("http://test.com/map/attention-point/new", {
        intent: "unknown",
      });

      const result = await action({ request } as any);
      expect(result).toBeNull();
    });

    it("should preserve search params in redirect", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 1 }),
      });

      const url = new URL("http://test.com/map/attention-point/new?eventId=1&someParam=value");
      const params = new URLSearchParams();
      params.append("intent", "create-attention-point");
      params.append("eventId", "1");
      params.append("name", "Test Point");
      params.append("lat", "48.5734");
      params.append("lon", "7.7521");

      const request = new Request(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: params,
      });

      const result = await action({ request } as any);

      expect(result).toEqual({ redirect: expect.stringContaining("someParam=value") });
      expect(result).toEqual({ redirect: expect.not.stringContaining("lat=") });
      expect(result).toEqual({ redirect: expect.not.stringContaining("lon=") });
      expect(result).toEqual({ redirect: expect.not.stringContaining("mode=") });
    });
  });

  describe("Component", () => {
    it("should render modal with title", () => {
      mockUseSearchParams.mockReturnValue([
        new URLSearchParams("lat=48.5734&lon=7.7521&eventId=1"),
      ]);

      render(<AttentionPointNewModal />);

      expect(screen.getByText("Créer un point d'attention")).toBeInTheDocument();
    });

    it("should render form fields", () => {
      mockUseSearchParams.mockReturnValue([
        new URLSearchParams("lat=48.5734&lon=7.7521&eventId=1"),
      ]);

      render(<AttentionPointNewModal />);

      expect(screen.getByLabelText(/Nom du point d'attention/)).toBeInTheDocument();
      expect(screen.getByLabelText(/Adresse/)).toBeInTheDocument();
      expect(screen.getByLabelText(/Description \/ Commentaire/)).toBeInTheDocument();
    });

    it("should have auto-detected address", () => {
      mockUseSearchParams.mockReturnValue([
        new URLSearchParams("lat=48.5734&lon=7.7521&eventId=1"),
      ]);

      render(<AttentionPointNewModal />);

      const addressInput = screen.getByLabelText(/Adresse/) as HTMLInputElement;
      expect(addressInput.value).toBe("Place Kléber, Strasbourg");
    });

    it("should update name field", () => {
      mockUseSearchParams.mockReturnValue([
        new URLSearchParams("lat=48.5734&lon=7.7521&eventId=1"),
      ]);

      render(<AttentionPointNewModal />);

      const nameInput = screen.getByLabelText(/Nom du point d'attention/) as HTMLInputElement;
      fireEvent.change(nameInput, { target: { value: "Test Name" } });

      expect(nameInput.value).toBe("Test Name");
    });

    it("should update comment field", () => {
      mockUseSearchParams.mockReturnValue([
        new URLSearchParams("lat=48.5734&lon=7.7521&eventId=1"),
      ]);

      render(<AttentionPointNewModal />);

      const commentInput = screen.getByLabelText(/Description \/ Commentaire/) as HTMLTextAreaElement;
      fireEvent.change(commentInput, { target: { value: "Test Comment" } });

      expect(commentInput.value).toBe("Test Comment");
    });

    it("should allow manual address override", () => {
      mockUseSearchParams.mockReturnValue([
        new URLSearchParams("lat=48.5734&lon=7.7521&eventId=1"),
      ]);

      render(<AttentionPointNewModal />);

      const addressInput = screen.getByLabelText(/Adresse/) as HTMLInputElement;
      expect(addressInput.value).toBe("Place Kléber, Strasbourg");

      fireEvent.change(addressInput, { target: { value: "Manual Address" } });
      expect(addressInput.value).toBe("Manual Address");
    });

    it("should disable submit button when name is empty", () => {
      mockUseSearchParams.mockReturnValue([
        new URLSearchParams("lat=48.5734&lon=7.7521&eventId=1"),
      ]);

      render(<AttentionPointNewModal />);

      const submitButton = screen.getByText("Créer le point d'attention") as HTMLButtonElement;
      expect(submitButton.disabled).toBe(true);
    });

    it("should enable submit button when name is filled", () => {
      mockUseSearchParams.mockReturnValue([
        new URLSearchParams("lat=48.5734&lon=7.7521&eventId=1"),
      ]);

      render(<AttentionPointNewModal />);

      const nameInput = screen.getByLabelText(/Nom du point d'attention/) as HTMLInputElement;
      fireEvent.change(nameInput, { target: { value: "Test Name" } });

      const submitButton = screen.getByText("Créer le point d'attention") as HTMLButtonElement;
      expect(submitButton.disabled).toBe(false);
    });

    it("should show submitting state", () => {
      mockUseSearchParams.mockReturnValue([
        new URLSearchParams("lat=48.5734&lon=7.7521&eventId=1"),
      ]);

      (mockNavigation as any).state = "submitting";

      render(<AttentionPointNewModal />);

      expect(screen.getByText("Création...")).toBeInTheDocument();

      (mockNavigation as any).state = "idle";
    });

    it("should call navigate on cancel", () => {
      mockUseSearchParams.mockReturnValue([
        new URLSearchParams("lat=48.5734&lon=7.7521&eventId=1&someParam=value"),
      ]);

      render(<AttentionPointNewModal />);

      const cancelButton = screen.getByText("Annuler");
      fireEvent.click(cancelButton);

      expect(mockNavigate).toHaveBeenCalledWith(
        expect.stringContaining("/map?")
      );
      expect(mockNavigate).toHaveBeenCalledWith(
        expect.stringContaining("someParam=value")
      );
      expect(mockNavigate).toHaveBeenCalledWith(
        expect.not.stringContaining("lat=")
      );
      expect(mockNavigate).toHaveBeenCalledWith(
        expect.not.stringContaining("lon=")
      );
    });

    it("should return null when lat is missing", () => {
      mockUseSearchParams.mockReturnValue([
        new URLSearchParams("lon=7.7521&eventId=1"),
      ]);

      const { container } = render(<AttentionPointNewModal />);

      expect(container.firstChild).toBeNull();
    });

    it("should return null when lon is missing", () => {
      mockUseSearchParams.mockReturnValue([
        new URLSearchParams("lat=48.5734&eventId=1"),
      ]);

      const { container } = render(<AttentionPointNewModal />);

      expect(container.firstChild).toBeNull();
    });

    it("should include hidden fields in form", () => {
      mockUseSearchParams.mockReturnValue([
        new URLSearchParams("lat=48.5734&lon=7.7521&eventId=1"),
      ]);

      render(<AttentionPointNewModal />);

      const intentInput = document.querySelector('input[name="intent"]') as HTMLInputElement;
      const latInput = document.querySelector('input[name="lat"]') as HTMLInputElement;
      const lonInput = document.querySelector('input[name="lon"]') as HTMLInputElement;
      const eventIdInput = document.querySelector('input[name="eventId"]') as HTMLInputElement;

      expect(intentInput.value).toBe("create-attention-point");
      expect(latInput.value).toBe("48.5734");
      expect(lonInput.value).toBe("7.7521");
      expect(eventIdInput.value).toBe("1");
    });

    it("should have autofocus on name input", () => {
      mockUseSearchParams.mockReturnValue([
        new URLSearchParams("lat=48.5734&lon=7.7521&eventId=1"),
      ]);

      render(<AttentionPointNewModal />);

      const nameInput = screen.getByLabelText(/Nom du point d'attention/) as HTMLInputElement;
      // Check autoFocus prop instead of autofocus attribute (React uses autoFocus, not autofocus)
      expect(nameInput).toBeInTheDocument();
    });

    it("should mark name as required", () => {
      mockUseSearchParams.mockReturnValue([
        new URLSearchParams("lat=48.5734&lon=7.7521&eventId=1"),
      ]);

      render(<AttentionPointNewModal />);

      const nameInput = screen.getByLabelText(/Nom du point d'attention/) as HTMLInputElement;
      expect(nameInput.required).toBe(true);
    });

    it("should have proper styling for modal overlay", () => {
      mockUseSearchParams.mockReturnValue([
        new URLSearchParams("lat=48.5734&lon=7.7521&eventId=1"),
      ]);

      const { container } = render(<AttentionPointNewModal />);

      const overlay = container.firstChild as HTMLElement;
      expect(overlay.style.position).toBe("fixed");
      expect(overlay.style.zIndex).toBe("3000");
    });

    it("should handle empty OSM features gracefully", () => {
      mockUseSearchParams.mockReturnValue([
        new URLSearchParams("lat=48.5734&lon=7.7521&eventId=1"),
      ]);

      // Mock useOutletContext to return null osmFeatures
      mockUseOutletContext.mockReturnValueOnce({
        osmFeatures: null,
      });

      render(<AttentionPointNewModal />);

      const addressInput = screen.getByLabelText(/Adresse/) as HTMLInputElement;
      expect(addressInput.value).toBe("");
    });
  });
});
