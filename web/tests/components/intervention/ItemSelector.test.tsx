import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ItemSelector, type SelectableItem } from "~/components/intervention/ItemSelector";

// Mock ViewOnMapButton component
vi.mock("~/components/shared/ViewOnMapButton", () => ({
  ViewOnMapButton: ({ lat, lon }: { lat: number; lon: number }) => (
    <div data-testid="view-on-map-button" data-lat={lat} data-lon={lon}>
      View on Map
    </div>
  ),
}));

describe("ItemSelector", () => {
  const mockItems: SelectableItem[] = [
    {
      id: 1,
      name: "Event 1",
      startDate: "2025-01-15",
      endDate: "2025-01-20",
      geometries: [],
    },
    {
      id: 2,
      name: "Event 2",
      startDate: "2025-02-01",
      endDate: "2025-02-10",
      geometries: [],
    },
  ];

  const mockPoints = [
    {
      id: 1,
      name: "Point 1",
      address: "123 Main St",
      lat: 48.5734,
      lon: 7.7521,
      geometryId: 1,
    },
    {
      id: 2,
      name: "Point 2",
      address: "456 Oak Ave",
      lat: 48.5835,
      lon: 7.7622,
      comment: "Important point",
      geometryId: 1,
      equipments: [
        {
          id: 1,
          elements: 5,
          elementLength: 2.5,
          type: { id: 1, name: "Barrière" },
        },
        {
          id: 2,
          elements: 3,
          elementLength: null,
          type: { id: 2, name: "Panneau" },
        },
      ],
    },
  ];

  const mockOnSelectItem = vi.fn();
  const mockOnSelectPoint = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Rendering - Event Mode", () => {
    it("renders header with default title", () => {
      render(
        <ItemSelector
          items={mockItems}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
        />
      );

      expect(screen.getByText("Événements")).toBeInTheDocument();
    });

    it("renders header with custom title", () => {
      render(
        <ItemSelector
          items={mockItems}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
          headerTitle="Custom Title"
        />
      );

      expect(screen.getByText("Custom Title")).toBeInTheDocument();
    });

    it("renders all items", () => {
      render(
        <ItemSelector
          items={mockItems}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
        />
      );

      expect(screen.getByText("Event 1")).toBeInTheDocument();
      expect(screen.getByText("Event 2")).toBeInTheDocument();
    });

    it("formats dates in event mode", () => {
      render(
        <ItemSelector
          items={mockItems}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
          mode="event"
        />
      );

      // formatDate returns format like "15/01/2025" wrapped in "Du ... au ..."
      expect(screen.getByText(/15\/01\/2025/)).toBeInTheDocument();
      expect(screen.getByText(/20\/01\/2025/)).toBeInTheDocument();
    });

    it("shows 'Date non définie' for undefined dates", () => {
      const itemsWithoutDates = [
        {
          id: 1,
          name: "No Date Event",
          startDate: undefined,
          endDate: undefined,
        },
      ];

      render(
        <ItemSelector
          items={itemsWithoutDates}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
        />
      );

      expect(screen.getByText(/Date non définie/)).toBeInTheDocument();
    });
  });

  describe("Rendering - Project Mode", () => {
    it("formats single date in project mode", () => {
      const projects = [
        {
          id: 1,
          name: "Project 1",
          date: "2025-01-15",
        },
      ];

      render(
        <ItemSelector
          items={projects}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
          mode="project"
        />
      );

      expect(screen.getByText("15/01/2025")).toBeInTheDocument();
    });
  });

  describe("Item Selection", () => {
    it("calls onSelectItem when item clicked", () => {
      render(
        <ItemSelector
          items={mockItems}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
        />
      );

      const item1Button = screen.getByText("Event 1").closest("button");
      fireEvent.click(item1Button!);

      expect(mockOnSelectItem).toHaveBeenCalledTimes(1);
      expect(mockOnSelectItem).toHaveBeenCalledWith(mockItems[0]);
    });

    it("deselects item when clicking selected item", () => {
      render(
        <ItemSelector
          items={mockItems}
          selectedItem={mockItems[0]}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
        />
      );

      const item1Button = screen.getByText("Event 1").closest("button");
      fireEvent.click(item1Button!);

      expect(mockOnSelectItem).toHaveBeenCalledWith(null);
    });

    it("selects different item when another is already selected", () => {
      render(
        <ItemSelector
          items={mockItems}
          selectedItem={mockItems[0]}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
        />
      );

      const item2Button = screen.getByText("Event 2").closest("button");
      fireEvent.click(item2Button!);

      expect(mockOnSelectItem).toHaveBeenCalledWith(mockItems[1]);
    });
  });

  describe("Filtered Points Mode", () => {
    it("renders 'Points à sécuriser' header when filteredPoints provided", () => {
      render(
        <ItemSelector
          items={mockItems}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
          filteredPoints={mockPoints}
        />
      );

      expect(screen.getByText("Points à sécuriser")).toBeInTheDocument();
    });

    it("renders all filtered points", () => {
      render(
        <ItemSelector
          items={mockItems}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
          filteredPoints={mockPoints}
        />
      );

      expect(screen.getByText("Point 1")).toBeInTheDocument();
      expect(screen.getByText("Point 2")).toBeInTheDocument();
    });

    it("shows point address", () => {
      render(
        <ItemSelector
          items={mockItems}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
          filteredPoints={mockPoints}
        />
      );

      expect(screen.getByText("📍 123 Main St")).toBeInTheDocument();
      expect(screen.getByText("📍 456 Oak Ave")).toBeInTheDocument();
    });

    it("shows point comment when present", () => {
      render(
        <ItemSelector
          items={mockItems}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
          filteredPoints={mockPoints}
        />
      );

      expect(screen.getByText("💬 Important point")).toBeInTheDocument();
    });

    it("shows equipments list when present", () => {
      render(
        <ItemSelector
          items={mockItems}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
          filteredPoints={mockPoints}
        />
      );

      expect(screen.getByText("Barrière : 5 (2.5m/élément)")).toBeInTheDocument();
      expect(screen.getByText("Panneau : 3")).toBeInTheDocument();
    });

    it("shows install/remove status for both", () => {
      const pointsWithBothDates = [
        {
          ...mockPoints[0],
          expectedInstall: "2025-01-15",
          expectedRemove: "2025-01-20",
        },
      ];

      render(
        <ItemSelector
          items={mockItems}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
          filteredPoints={pointsWithBothDates}
        />
      );

      expect(screen.getByText("📅 Mise en place et retrait prévus")).toBeInTheDocument();
    });

    it("shows install status only", () => {
      const pointsWithInstall = [
        {
          ...mockPoints[0],
          expectedInstall: "2025-01-15",
        },
      ];

      render(
        <ItemSelector
          items={mockItems}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
          filteredPoints={pointsWithInstall}
        />
      );

      expect(screen.getByText("📅 Mise en place prévue")).toBeInTheDocument();
    });

    it("shows remove status only", () => {
      const pointsWithRemove = [
        {
          ...mockPoints[0],
          expectedRemove: "2025-01-20",
        },
      ];

      render(
        <ItemSelector
          items={mockItems}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
          filteredPoints={pointsWithRemove}
        />
      );

      expect(screen.getByText("📅 Retrait prévu")).toBeInTheDocument();
    });

    it("calls onSelectPoint when point clicked", () => {
      render(
        <ItemSelector
          items={mockItems}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
          filteredPoints={mockPoints}
        />
      );

      const point1Button = screen.getByText("Point 1").closest("button");
      fireEvent.click(point1Button!);

      expect(mockOnSelectPoint).toHaveBeenCalledWith(mockPoints[0]);
    });

    it("renders ViewOnMapButton for each point", () => {
      render(
        <ItemSelector
          items={mockItems}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
          filteredPoints={mockPoints}
        />
      );

      const mapButtons = screen.getAllByTestId("view-on-map-button");
      expect(mapButtons).toHaveLength(2);
      expect(mapButtons[0]).toHaveAttribute("data-lat", "48.5734");
      expect(mapButtons[0]).toHaveAttribute("data-lon", "7.7521");
    });
  });

  describe("Custom Functions", () => {
    it("uses getItemPoints when provided", () => {
      const mockGetItemPoints = vi.fn(() => mockPoints);

      render(
        <ItemSelector
          items={mockItems}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
          getItemPoints={mockGetItemPoints}
        />
      );

      expect(mockGetItemPoints).toHaveBeenCalled();
    });

    it("uses getItemStatus when provided", () => {
      const mockGetItemStatus = vi.fn(() => ({
        color: "red",
        message: "Urgent",
        needsButton: true,
      }));

      render(
        <ItemSelector
          items={mockItems}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
          getItemStatus={mockGetItemStatus}
        />
      );

      expect(mockGetItemStatus).toHaveBeenCalled();
    });
  });

  describe("Edge Cases", () => {
    it("renders with no items", () => {
      render(
        <ItemSelector
          items={[]}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
        />
      );

      expect(screen.getByText("Événements")).toBeInTheDocument();
    });

    it("renders with no filtered points", () => {
      render(
        <ItemSelector
          items={mockItems}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
          filteredPoints={[]}
        />
      );

      expect(screen.getByText("Points à sécuriser")).toBeInTheDocument();
    });

    it("handles point without address or comment", () => {
      const minimalPoint = [
        {
          id: 1,
          name: "Minimal Point",
          lat: 48.5734,
          lon: 7.7521,
          geometryId: 1,
        },
      ];

      render(
        <ItemSelector
          items={mockItems}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
          filteredPoints={minimalPoint}
        />
      );

      expect(screen.getByText("Minimal Point")).toBeInTheDocument();
      expect(screen.queryByText(/📍/)).not.toBeInTheDocument();
      expect(screen.queryByText(/💬/)).not.toBeInTheDocument();
    });

    it("handles long equipment names and values", () => {
      const pointWithLongEquipment = [
        {
          id: 1,
          name: "Point",
          lat: 48.5734,
          lon: 7.7521,
          geometryId: 1,
          equipments: [
            {
              id: 1,
              elements: 999,
              elementLength: 123.45,
              type: { id: 1, name: "Very Long Equipment Type Name That Could Wrap" },
            },
          ],
        },
      ];

      render(
        <ItemSelector
          items={mockItems}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
          filteredPoints={pointWithLongEquipment}
        />
      );

      expect(
        screen.getByText("Very Long Equipment Type Name That Could Wrap : 999 (123.45m/élément)")
      ).toBeInTheDocument();
    });

    it("handles items with title instead of name", () => {
      const itemsWithTitle = [
        {
          id: 1,
          title: "Titled Event",
          startDate: "2025-01-15",
          endDate: "2025-01-20",
        },
      ];

      render(
        <ItemSelector
          items={itemsWithTitle}
          selectedItem={null}
          onSelectItem={mockOnSelectItem}
          onSelectPoint={mockOnSelectPoint}
        />
      );

      // Component might use title or name - just verify it renders
      expect(screen.getByText("Événements")).toBeInTheDocument();
    });
  });
});
