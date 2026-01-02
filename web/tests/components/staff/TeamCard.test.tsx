import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TeamCard } from "~/components/staff/TeamCard";

// Mock MemberCard component
vi.mock("~/components/staff/MemberCard", () => ({
  MemberCard: ({
    user,
    teamId,
    onRemove,
  }: {
    user: any;
    teamId: number;
    onRemove: (teamId: number, userId: number) => void;
  }) => (
    <div data-testid={`member-card-${user.id}`}>
      <span>{user.firstName} {user.lastName}</span>
      <button onClick={() => onRemove(teamId, user.id)}>Remove</button>
    </div>
  ),
}));

describe("TeamCard", () => {
  const mockOnToggle = vi.fn();
  const mockOnAddMembers = vi.fn();
  const mockOnRemoveMember = vi.fn();
  const mockOnDeleteTeam = vi.fn();

  const mockTeam = {
    id: 1,
    number: 1,
    name: "Équipe Alpha",
    users: [
      {
        id: 101,
        firstName: "Alice",
        lastName: "Dupont",
        email: "alice@test.com",
        phone: "0123456789",
        address: "123 Main St",
      },
      {
        id: 102,
        firstName: "Bob",
        lastName: "Martin",
        email: "bob@test.com",
      },
      {
        id: 103,
        firstName: "Charlie",
        lastName: "Bernard",
      },
    ],
    event: {
      id: 1,
      title: "Test Event",
      startDate: "2024-01-01",
    },
    eventId: 1,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Rendering - Collapsed State", () => {
    it("renders team name when collapsed", () => {
      render(
        <TeamCard
          team={mockTeam}
          isExpanded={false}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      expect(screen.getByText("Équipe Alpha")).toBeInTheDocument();
    });

    it("renders employee count when collapsed", () => {
      render(
        <TeamCard
          team={mockTeam}
          isExpanded={false}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      expect(screen.getByText("3 employés")).toBeInTheDocument();
    });

    it("renders singular 'employé' for single user", () => {
      const singleUserTeam = {
        ...mockTeam,
        users: [mockTeam.users[0]],
      };

      render(
        <TeamCard
          team={singleUserTeam}
          isExpanded={false}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      expect(screen.getByText("1 employé")).toBeInTheDocument();
    });

    it("renders down arrow when collapsed", () => {
      render(
        <TeamCard
          team={mockTeam}
          isExpanded={false}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      expect(screen.getByText("▼")).toBeInTheDocument();
    });

    it("does not render members when collapsed", () => {
      render(
        <TeamCard
          team={mockTeam}
          isExpanded={false}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      expect(screen.queryByTestId("member-card-101")).not.toBeInTheDocument();
      expect(screen.queryByTestId("member-card-102")).not.toBeInTheDocument();
      expect(screen.queryByTestId("member-card-103")).not.toBeInTheDocument();
    });

    it("does not render add employees button when collapsed", () => {
      render(
        <TeamCard
          team={mockTeam}
          isExpanded={false}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      expect(
        screen.queryByText("Ajouter des employés")
      ).not.toBeInTheDocument();
    });
  });

  describe("Rendering - Expanded State", () => {
    it("renders team name when expanded", () => {
      render(
        <TeamCard
          team={mockTeam}
          isExpanded={true}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      expect(screen.getByText("Équipe Alpha")).toBeInTheDocument();
    });

    it("renders employee count when expanded", () => {
      render(
        <TeamCard
          team={mockTeam}
          isExpanded={true}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      expect(screen.getByText("3 employés")).toBeInTheDocument();
    });

    it("renders members section header when expanded", () => {
      render(
        <TeamCard
          team={mockTeam}
          isExpanded={true}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      expect(screen.getByText("Membres")).toBeInTheDocument();
    });

    it("renders all members when expanded", () => {
      render(
        <TeamCard
          team={mockTeam}
          isExpanded={true}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      expect(screen.getByTestId("member-card-101")).toBeInTheDocument();
      expect(screen.getByTestId("member-card-102")).toBeInTheDocument();
      expect(screen.getByTestId("member-card-103")).toBeInTheDocument();
    });

    it("renders members sorted by last name", () => {
      render(
        <TeamCard
          team={mockTeam}
          isExpanded={true}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      const memberCards = screen
        .getAllByTestId(/member-card-/)
        .map((el) => el.textContent);

      expect(memberCards).toEqual([
        "Charlie BernardRemove",
        "Alice DupontRemove",
        "Bob MartinRemove",
      ]);
    });

    it("renders add employees button when expanded", () => {
      render(
        <TeamCard
          team={mockTeam}
          isExpanded={true}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      expect(screen.getByText("Ajouter des employés")).toBeInTheDocument();
    });
  });

  describe("Toggle Functionality", () => {
    it("calls onToggle with team id when header is clicked (collapsed)", () => {
      render(
        <TeamCard
          team={mockTeam}
          isExpanded={false}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      const header = screen.getByText("Équipe Alpha").closest("div");
      fireEvent.click(header!);

      expect(mockOnToggle).toHaveBeenCalledWith(1);
      expect(mockOnToggle).toHaveBeenCalledTimes(1);
    });

    it("calls onToggle with team id when header is clicked (expanded)", () => {
      render(
        <TeamCard
          team={mockTeam}
          isExpanded={true}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      const header = screen.getByText("Équipe Alpha").closest("div");
      fireEvent.click(header!);

      expect(mockOnToggle).toHaveBeenCalledWith(1);
      expect(mockOnToggle).toHaveBeenCalledTimes(1);
    });
  });

  describe("Add Members Functionality", () => {
    it("calls onAddMembers with team id when button is clicked", () => {
      render(
        <TeamCard
          team={mockTeam}
          isExpanded={true}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      const addButton = screen.getByText("Ajouter des employés");
      fireEvent.click(addButton);

      expect(mockOnAddMembers).toHaveBeenCalledWith(1);
      expect(mockOnAddMembers).toHaveBeenCalledTimes(1);
    });
  });

  describe("Remove Member Functionality", () => {
    it("passes onRemoveMember to MemberCard components", () => {
      render(
        <TeamCard
          team={mockTeam}
          isExpanded={true}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      // Click remove button for first member (Charlie Bernard, id 103)
      const removeButtons = screen.getAllByText("Remove");
      fireEvent.click(removeButtons[0]);

      expect(mockOnRemoveMember).toHaveBeenCalledWith(1, 103);
      expect(mockOnRemoveMember).toHaveBeenCalledTimes(1);
    });
  });

  describe("Empty Team", () => {
    it("renders team with no members", () => {
      const emptyTeam = {
        ...mockTeam,
        users: [],
      };

      render(
        <TeamCard
          team={emptyTeam}
          isExpanded={true}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      expect(screen.getByText("Équipe Alpha")).toBeInTheDocument();
      expect(screen.getByText("0 employé")).toBeInTheDocument();
      expect(screen.queryByTestId(/member-card-/)).not.toBeInTheDocument();
    });

    it("still renders add employees button for empty team", () => {
      const emptyTeam = {
        ...mockTeam,
        users: [],
      };

      render(
        <TeamCard
          team={emptyTeam}
          isExpanded={true}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      expect(screen.getByText("Ajouter des employés")).toBeInTheDocument();
    });
  });

  describe("Styling - Collapsed State", () => {
    it("applies white background to header when collapsed", () => {
      const { container } = render(
        <TeamCard
          team={mockTeam}
          isExpanded={false}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      // Get the clickable header div (parent of the div containing team name)
      const teamNameDiv = screen.getByText("Équipe Alpha").parentElement;
      const header = teamNameDiv?.parentElement;
      expect(header).toHaveStyle({ backgroundColor: "rgb(255, 255, 255)" });
    });

    it("applies dark text color when collapsed", () => {
      const { container } = render(
        <TeamCard
          team={mockTeam}
          isExpanded={false}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      const teamNameDiv = screen.getByText("Équipe Alpha").parentElement;
      const header = teamNameDiv?.parentElement;
      expect(header).toHaveStyle({ color: "rgb(51, 51, 51)" });
    });

    it("applies pointer cursor to header", () => {
      const { container } = render(
        <TeamCard
          team={mockTeam}
          isExpanded={false}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      const teamNameDiv = screen.getByText("Équipe Alpha").parentElement;
      const header = teamNameDiv?.parentElement;
      expect(header).toHaveStyle({ cursor: "pointer" });
    });

    it("rotates arrow to 0deg when collapsed", () => {
      const { container } = render(
        <TeamCard
          team={mockTeam}
          isExpanded={false}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      const arrow = screen.getByText("▼");
      expect(arrow).toHaveStyle({ transform: "rotate(0deg)" });
    });
  });

  describe("Styling - Expanded State", () => {
    it("applies purple background to header when expanded", () => {
      const { container } = render(
        <TeamCard
          team={mockTeam}
          isExpanded={true}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      const teamNameDiv = screen.getByText("Équipe Alpha").parentElement;
      const header = teamNameDiv?.parentElement;
      expect(header).toHaveStyle({ backgroundColor: "rgb(201, 151, 234)" });
    });

    it("applies white text color when expanded", () => {
      const { container } = render(
        <TeamCard
          team={mockTeam}
          isExpanded={true}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      const teamNameDiv = screen.getByText("Équipe Alpha").parentElement;
      const header = teamNameDiv?.parentElement;
      expect(header).toHaveStyle({ color: "rgb(255, 255, 255)" });
    });

    it("rotates arrow to 180deg when expanded", () => {
      const { container } = render(
        <TeamCard
          team={mockTeam}
          isExpanded={true}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      const arrow = screen.getByText("▼");
      expect(arrow).toHaveStyle({ transform: "rotate(180deg)" });
    });

    it("applies purple color to members header", () => {
      const { container } = render(
        <TeamCard
          team={mockTeam}
          isExpanded={true}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      const membersHeader = screen.getByText("Membres");
      expect(membersHeader).toHaveStyle({ color: "#8A33A6" });
    });

    it("applies grid layout to members container", () => {
      const { container } = render(
        <TeamCard
          team={mockTeam}
          isExpanded={true}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      // Find the container with all member cards
      const memberCard = screen.getByTestId("member-card-101");
      const gridContainer = memberCard.parentElement;
      expect(gridContainer).toHaveStyle({
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
      });
    });

    it("styles add employees button with purple background", () => {
      const { container } = render(
        <TeamCard
          team={mockTeam}
          isExpanded={true}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      const addButton = screen.getByText("Ajouter des employés");
      expect(addButton).toHaveStyle({
        backgroundColor: "rgb(201, 151, 234)",
        color: "rgb(255, 255, 255)",
      });
    });

    it("styles add employees button as full width", () => {
      const { container } = render(
        <TeamCard
          team={mockTeam}
          isExpanded={true}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
          onDeleteTeam={mockOnDeleteTeam}
        />
      );

      const addButton = screen.getByText("Ajouter des employés");
      expect(addButton).toHaveStyle({ flex: "1" });
    });
  });

  describe("Card Container Styling", () => {
    it("applies white background to card container", () => {
      const { container } = render(
        <TeamCard
          team={mockTeam}
          isExpanded={false}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      const cardContainer = container.firstChild as HTMLElement;
      expect(cardContainer).toHaveStyle({
        backgroundColor: "rgb(255, 255, 255)",
        borderRadius: "8px",
      });
    });

    it("applies box shadow to card container", () => {
      const { container } = render(
        <TeamCard
          team={mockTeam}
          isExpanded={false}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      const cardContainer = container.firstChild as HTMLElement;
      expect(cardContainer).toHaveStyle({
        boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
      });
    });

    it("applies overflow hidden to card container", () => {
      const { container } = render(
        <TeamCard
          team={mockTeam}
          isExpanded={false}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      const cardContainer = container.firstChild as HTMLElement;
      expect(cardContainer).toHaveStyle({ overflow: "hidden" });
    });
  });

  describe("Team Name Styling", () => {
    it("applies large font size to team name", () => {
      render(
        <TeamCard
          team={mockTeam}
          isExpanded={false}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      const teamName = screen.getByText("Équipe Alpha");
      expect(teamName).toHaveStyle({
        fontSize: "1.3rem",
        fontWeight: "600",
      });
    });
  });

  describe("Header Hover Interactions", () => {
    it("should change background color on mouse enter when collapsed", () => {
      const { container } = render(
        <TeamCard
          team={mockTeam}
          isExpanded={false}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      // Find the header div (parent.parent of the h2 with team name)
      const teamNameEl = screen.getByText("Équipe Alpha");
      const header = teamNameEl.parentElement?.parentElement;
      
      if (header) {
        fireEvent.mouseEnter(header);
        expect((header as HTMLElement).style.backgroundColor).toBe("rgb(240, 240, 240)");
      }
    });

    it("should restore background color on mouse leave when collapsed", () => {
      const { container } = render(
        <TeamCard
          team={mockTeam}
          isExpanded={false}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      const teamNameEl = screen.getByText("Équipe Alpha");
      const header = teamNameEl.parentElement?.parentElement;
      
      if (header) {
        fireEvent.mouseEnter(header);
        fireEvent.mouseLeave(header);
        expect((header as HTMLElement).style.backgroundColor).toBe("white");
      }
    });

    it("should change background color on mouse enter when expanded", () => {
      const { container } = render(
        <TeamCard
          team={mockTeam}
          isExpanded={true}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      const teamNameEl = screen.getByText("Équipe Alpha");
      const header = teamNameEl.parentElement?.parentElement;
      
      if (header) {
        fireEvent.mouseEnter(header);
        expect((header as HTMLElement).style.backgroundColor).toBe("rgb(184, 135, 218)");
      }
    });

    it("should restore background color on mouse leave when expanded", () => {
      const { container } = render(
        <TeamCard
          team={mockTeam}
          isExpanded={true}
          onToggle={mockOnToggle}
          onAddMembers={mockOnAddMembers}
          onRemoveMember={mockOnRemoveMember}
        />
      );

      const teamNameEl = screen.getByText("Équipe Alpha");
      const header = teamNameEl.parentElement?.parentElement;
      
      if (header) {
        fireEvent.mouseEnter(header);
        fireEvent.mouseLeave(header);
        expect((header as HTMLElement).style.backgroundColor).toBe("rgb(201, 151, 234)");
      }
    });
  });
});
