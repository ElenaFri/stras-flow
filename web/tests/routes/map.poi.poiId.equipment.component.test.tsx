import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { loader, action } from "~/routes/map.poi.$poiId.equipment";
import EquipmentModal from "~/routes/map.poi.$poiId.equipment";

const mockNavigate = vi.fn();
const mockSearchParams = [new URLSearchParams(), vi.fn()];
let mockParams = { poiId: "1" };
let mockOutletContext: any = {
  equipmentTypes: [
    {
      id: 1,
      name: "Barrière",
      sizes: ["2m", "3m"],
    },
    {
      id: 2,
      name: "Rubalise",
      sizes: ["50m"],
    },
  ],
  pois: [
    { id: 1, name: "POI Test 1", lat: 48.5, lon: 7.5 },
    { id: 2, name: "POI Test 2", lat: 48.6, lon: 7.6 },
  ],
};

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    redirect: vi.fn((path: string) => {
      throw new Error(`Redirect to ${path}`);
    }),
    Form: ({ children, ...props }: any) => <form {...props}>{children}</form>,
    useNavigate: () => mockNavigate,
    useSearchParams: () => mockSearchParams,
    useParams: () => mockParams,
    useOutletContext: () => mockOutletContext,
  };
});

vi.mock("~/components/common/DraggableModal", () => ({
  DraggableModal: ({ children, isOpen, onClose, title }: any) => (
    <div data-testid="draggable-modal">
      <div data-testid="modal-title">{title}</div>
      <button onClick={onClose} data-testid="modal-close">
        Close
      </button>
      {children}
    </div>
  ),
}));

describe("map.poi.$poiId.equipment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
    window.confirm = vi.fn(() => true);
    mockParams = { poiId: "1" };
    mockOutletContext = {
      equipmentTypes: [
        {
          id: 1,
          name: "Barrière",
          sizes: ["2m", "3m"],
        },
        {
          id: 2,
          name: "Rubalise",
          sizes: ["50m"],
        },
      ],
      pois: [
        { id: 1, name: "POI Test 1", lat: 48.5, lon: 7.5 },
        { id: 2, name: "POI Test 2", lat: 48.6, lon: 7.6 },
      ],
    };
  });

  describe("loader", () => {
    it("should return null", async () => {
      const result = await loader({ params: { poiId: "1" } } as any);
      expect(result).toBeNull();
    });
  });

  describe("action - delete-poi", () => {
    it("should delete POI and redirect", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
      });

      const formData = new FormData();
      formData.append("intent", "delete-poi");

      const url = new URL("http://localhost/map/poi/1/equipment?eventId=1");
      const request = {
        url: url.toString(),
        formData: async () => formData,
      };

      await expect(
        action({ request, params: { poiId: "1" } } as any)
      ).rejects.toThrow("Redirect to /map?eventId=1");

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/points/1"),
        expect.objectContaining({ method: "DELETE" })
      );
    });

    it("should throw error if poiId is invalid", async () => {
      const formData = new FormData();
      formData.append("intent", "delete-poi");

      const url = new URL("http://localhost/map/poi/abc/equipment");
      const request = {
        url: url.toString(),
        formData: async () => formData,
      };

      await expect(
        action({ request, params: { poiId: "abc" } } as any)
      ).rejects.toThrow("ID de POI invalide");
    });

    it("should throw error if poiId is missing", async () => {
      const formData = new FormData();
      formData.append("intent", "delete-poi");

      const url = new URL("http://localhost/map/poi//equipment");
      const request = {
        url: url.toString(),
        formData: async () => formData,
      };

      await expect(
        action({ request, params: {} } as any)
      ).rejects.toThrow("ID de POI invalide");
    });

    it("should throw error on fetch failure", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 500,
      });

      const formData = new FormData();
      formData.append("intent", "delete-poi");

      const url = new URL("http://localhost/map/poi/1/equipment");
      const request = {
        url: url.toString(),
        formData: async () => formData,
      };

      await expect(
        action({ request, params: { poiId: "1" } } as any)
      ).rejects.toThrow("Erreur lors de la suppression du POI");
    });

    it("should not throw error on 404", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 404,
      });

      const formData = new FormData();
      formData.append("intent", "delete-poi");

      const url = new URL("http://localhost/map/poi/1/equipment?eventId=1");
      const request = {
        url: url.toString(),
        formData: async () => formData,
      };

      await expect(
        action({ request, params: { poiId: "1" } } as any)
      ).rejects.toThrow("Redirect to /map?eventId=1");
    });
  });

  describe("action - unknown intent", () => {
    it("should redirect for unknown intent", async () => {
      const formData = new FormData();
      formData.append("intent", "unknown");

      const url = new URL("http://localhost/map/poi/1/equipment?eventId=1");
      const request = {
        url: url.toString(),
        formData: async () => formData,
      };

      await expect(
        action({ request, params: { poiId: "1" } } as any)
      ).rejects.toThrow("Redirect to /map?eventId=1");
    });

    it("should preserve search params on redirect", async () => {
      const formData = new FormData();
      formData.append("intent", "other");

      const url = new URL("http://localhost/map/poi/1/equipment?eventId=5&lat=48&lng=7");
      const request = {
        url: url.toString(),
        formData: async () => formData,
      };

      await expect(
        action({ request, params: { poiId: "1" } } as any)
      ).rejects.toThrow("Redirect to /map?eventId=5&lat=48&lng=7");
    });
  });

  describe("EquipmentModal component", () => {
    it("should render modal with title", () => {
      render(<EquipmentModal />);
      expect(screen.getByTestId("modal-title")).toHaveTextContent(
        "Ajouter un équipement"
      );
    });

    it("should display POI name", () => {
      render(<EquipmentModal />);
      expect(screen.getByText("POI Test 1")).toBeInTheDocument();
    });


    it("should populate equipment types from context", () => {
      render(<EquipmentModal />);
      expect(screen.getByText("Barrière")).toBeInTheDocument();
      expect(screen.getByText("Rubalise")).toBeInTheDocument();
    });

    it("should render elements input", () => {
      render(<EquipmentModal />);
      const inputs = screen.getAllByRole("spinbutton");
      expect(inputs.length).toBeGreaterThan(0);
    });

    it("should navigate back on cancel", () => {
      render(<EquipmentModal />);
      fireEvent.click(screen.getByTestId("modal-close"));
      expect(mockNavigate).toHaveBeenCalled();
    });

    it("should update elements on input change", () => {
      render(<EquipmentModal />);
      const inputs = screen.getAllByRole("spinbutton");
      const input = inputs[0] as HTMLInputElement;
      fireEvent.change(input, { target: { value: "5" } });
      expect(input.value).toBe("5");
    });

    it("should update type on select change", () => {
      render(<EquipmentModal />);
      const select = screen.getByRole("combobox") as HTMLSelectElement;
      fireEvent.change(select, { target: { value: "barriere" } });
      expect(select.value).toBe("barriere");
    });

    it("should return null when poiId is missing", () => {
      mockParams = {};
      const { container } = render(<EquipmentModal />);
      expect(container.firstChild).toBeNull();
    });

    it("should return null when POI not found in context", () => {
      mockParams = { poiId: "999" };
      const { container } = render(<EquipmentModal />);
      expect(container.firstChild).toBeNull();
    });

    it("should default elements to 1", () => {
      render(<EquipmentModal />);
      const inputs = screen.getAllByRole("spinbutton");
      const input = inputs[0] as HTMLInputElement;
      expect(input.value).toBe("1");
    });

    it("should handle equipment types with special characters", () => {
      mockOutletContext = {
        equipmentTypes: [
          {
            id: 1,
            name: "Barrière d'été",
            sizes: ["2m"],
          },
        ],
        pois: mockOutletContext.pois,
      };
      render(<EquipmentModal />);
      expect(screen.getByText("Barrière d'été")).toBeInTheDocument();
    });
  });
});

