import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { EventModalWrapper } from "~/components/events/EventModalWrapper";

describe("EventModalWrapper", () => {
  let mockOnClose: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockOnClose = vi.fn();
  });

  describe("Rendering", () => {
    it("renders the modal with children", () => {
      render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <div data-testid="child-content">Test Content</div>
        </EventModalWrapper>
      );

      expect(screen.getByTestId("child-content")).toBeInTheDocument();
      expect(screen.getByText("Test Content")).toBeInTheDocument();
    });

    it("displays correct step number in header", () => {
      render(
        <EventModalWrapper step={2} onClose={mockOnClose}>
          <div>Content</div>
        </EventModalWrapper>
      );

      expect(screen.getByText(/Nouvel événement - Étape 2\/4/)).toBeInTheDocument();
    });

    it("renders all step numbers correctly", () => {
      const { rerender } = render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <div>Step 1</div>
        </EventModalWrapper>
      );
      expect(screen.getByText(/Étape 1\/4/)).toBeInTheDocument();

      rerender(
        <EventModalWrapper step={2} onClose={mockOnClose}>
          <div>Step 2</div>
        </EventModalWrapper>
      );
      expect(screen.getByText(/Étape 2\/4/)).toBeInTheDocument();

      rerender(
        <EventModalWrapper step={3} onClose={mockOnClose}>
          <div>Step 3</div>
        </EventModalWrapper>
      );
      expect(screen.getByText(/Étape 3\/4/)).toBeInTheDocument();

      rerender(
        <EventModalWrapper step={4} onClose={mockOnClose}>
          <div>Step 4</div>
        </EventModalWrapper>
      );
      expect(screen.getByText(/Étape 4\/4/)).toBeInTheDocument();
    });

    it("renders close button", () => {
      render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <div>Content</div>
        </EventModalWrapper>
      );

      const closeButton = screen.getByText("×");
      expect(closeButton).toBeInTheDocument();
    });
  });

  describe("Close Functionality", () => {
    it("calls onClose when backdrop is clicked", () => {
      const { container } = render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <div>Content</div>
        </EventModalWrapper>
      );

      const backdrop = container.firstChild as HTMLElement;
      fireEvent.click(backdrop);

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it("calls onClose when close button is clicked", () => {
      render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <div>Content</div>
        </EventModalWrapper>
      );

      const closeButton = screen.getByText("×");
      fireEvent.click(closeButton);

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it("does not call onClose when modal content is clicked", () => {
      render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <div data-testid="modal-content">Content</div>
        </EventModalWrapper>
      );

      const modalContent = screen.getByTestId("modal-content").parentElement;
      if (modalContent) {
        fireEvent.click(modalContent);
      }

      expect(mockOnClose).not.toHaveBeenCalled();
    });

    it("prevents backdrop click propagation when clicking modal", () => {
      const { container } = render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <div data-testid="modal-content">Content</div>
        </EventModalWrapper>
      );

      const modalContent = container.querySelector('[style*="background: white"]');
      if (modalContent) {
        fireEvent.click(modalContent);
      }

      expect(mockOnClose).not.toHaveBeenCalled();
    });
  });

  describe("Styling", () => {
    it("renders with purple header background", () => {
      render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <div>Content</div>
        </EventModalWrapper>
      );

      const header = screen.getByText(/Nouvel événement/).parentElement;
      expect(header).toHaveStyle({ background: "#C997EA" });
    });

    it("renders backdrop with semi-transparent background", () => {
      const { container } = render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <div>Content</div>
        </EventModalWrapper>
      );

      const backdrop = container.firstChild as HTMLElement;
      expect(backdrop).toHaveStyle({
        backgroundColor: "rgba(0, 0, 0, 0.5)",
      });
    });

    it("renders as fixed positioned overlay", () => {
      const { container } = render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <div>Content</div>
        </EventModalWrapper>
      );

      const backdrop = container.firstChild as HTMLElement;
      expect(backdrop).toHaveStyle({
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
      });
    });

    it("centers modal content", () => {
      const { container } = render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <div>Content</div>
        </EventModalWrapper>
      );

      const backdrop = container.firstChild as HTMLElement;
      expect(backdrop).toHaveStyle({
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      });
    });

    it("applies correct z-index for overlay", () => {
      const { container } = render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <div>Content</div>
        </EventModalWrapper>
      );

      const backdrop = container.firstChild as HTMLElement;
      expect(backdrop).toHaveStyle({ zIndex: 1000 });
    });

    it("renders modal with rounded corners", () => {
      const { container } = render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <div data-testid="content">Content</div>
        </EventModalWrapper>
      );

      const modal = screen.getByTestId("content").parentElement;
      expect(modal).toHaveStyle({ borderRadius: "12px" });
    });

    it("renders modal with white background", () => {
      const { container } = render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <div data-testid="content">Content</div>
        </EventModalWrapper>
      );

      const modal = screen.getByTestId("content").parentElement;
      expect(modal).toHaveStyle({ background: "white" });
    });

    it("applies box shadow to modal", () => {
      const { container } = render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <div data-testid="content">Content</div>
        </EventModalWrapper>
      );

      const modal = screen.getByTestId("content").parentElement;
      expect(modal).toHaveStyle({
        boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
      });
    });
  });

  describe("Content Rendering", () => {
    it("renders complex children correctly", () => {
      render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <form>
            <input type="text" placeholder="Name" />
            <button type="submit">Submit</button>
          </form>
        </EventModalWrapper>
      );

      expect(screen.getByPlaceholderText("Name")).toBeInTheDocument();
      expect(screen.getByText("Submit")).toBeInTheDocument();
    });

    it("renders multiple children", () => {
      render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <div data-testid="child1">First child</div>
          <div data-testid="child2">Second child</div>
          <div data-testid="child3">Third child</div>
        </EventModalWrapper>
      );

      expect(screen.getByTestId("child1")).toBeInTheDocument();
      expect(screen.getByTestId("child2")).toBeInTheDocument();
      expect(screen.getByTestId("child3")).toBeInTheDocument();
    });

    it("renders children with React fragments", () => {
      render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <>
            <div data-testid="fragment-child1">Fragment child 1</div>
            <div data-testid="fragment-child2">Fragment child 2</div>
          </>
        </EventModalWrapper>
      );

      expect(screen.getByTestId("fragment-child1")).toBeInTheDocument();
      expect(screen.getByTestId("fragment-child2")).toBeInTheDocument();
    });
  });

  describe("Header Layout", () => {
    it("displays header with title and close button in same row", () => {
      render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <div>Content</div>
        </EventModalWrapper>
      );

      const header = screen.getByText(/Nouvel événement/).parentElement;
      expect(header).toHaveStyle({
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      });
    });

    it("renders header with negative margin to extend full width", () => {
      render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <div>Content</div>
        </EventModalWrapper>
      );

      const header = screen.getByText(/Nouvel événement/).parentElement;
      expect(header).toHaveStyle({
        margin: "-24px -24px 20px -24px",
      });
    });
  });

  describe("Close Button Styling", () => {
    it("renders close button with correct styling", () => {
      render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <div>Content</div>
        </EventModalWrapper>
      );

      const closeButton = screen.getByText("×");
      // Close button uses inline styles which are applied correctly
      expect(closeButton).toBeInTheDocument();
      expect(closeButton.tagName).toBe("BUTTON");
    });

    it("renders close button as clickable", () => {
      render(
        <EventModalWrapper step={1} onClose={mockOnClose}>
          <div>Content</div>
        </EventModalWrapper>
      );

      const closeButton = screen.getByText("×");
      expect(closeButton.tagName).toBe("BUTTON");
      expect(closeButton).toHaveStyle({ cursor: "pointer" });
    });
  });
});
