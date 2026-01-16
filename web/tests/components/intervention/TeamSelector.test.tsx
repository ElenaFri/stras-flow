import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TeamSelector } from "~/components/intervention/TeamSelector";

describe("TeamSelector", () => {
  const mockTeams = [
    { id: 1, name: "Team Alpha" },
    { id: 2, name: "Team Beta" },
    { id: 3, name: "Team Gamma" },
  ];

  it("should render a select element", () => {
    const onSelectTeam = vi.fn();
    render(<TeamSelector teams={mockTeams} selectedTeam={null} onSelectTeam={onSelectTeam} />);

    const select = screen.getByRole("combobox");
    expect(select).toBeInTheDocument();
  });

  it("should render 'Toutes les équipes' option", () => {
    const onSelectTeam = vi.fn();
    render(<TeamSelector teams={mockTeams} selectedTeam={null} onSelectTeam={onSelectTeam} />);

    const allTeamsOption = screen.getByText("Toutes les équipes");
    expect(allTeamsOption).toBeInTheDocument();
  });

  it("should render all team options", () => {
    const onSelectTeam = vi.fn();
    render(<TeamSelector teams={mockTeams} selectedTeam={null} onSelectTeam={onSelectTeam} />);

    expect(screen.getByText("Team Alpha")).toBeInTheDocument();
    expect(screen.getByText("Team Beta")).toBeInTheDocument();
    expect(screen.getByText("Team Gamma")).toBeInTheDocument();
  });

  it("should call onSelectTeam with null when 'Toutes les équipes' is selected", () => {
    const onSelectTeam = vi.fn();
    render(<TeamSelector teams={mockTeams} selectedTeam={mockTeams[0]} onSelectTeam={onSelectTeam} />);

    const select = screen.getByRole("combobox") as HTMLSelectElement;
    fireEvent.change(select, { target: { value: "all" } });

    expect(onSelectTeam).toHaveBeenCalledWith(null);
  });

  it("should call onSelectTeam with the selected team", () => {
    const onSelectTeam = vi.fn();
    render(<TeamSelector teams={mockTeams} selectedTeam={null} onSelectTeam={onSelectTeam} />);

    const select = screen.getByRole("combobox") as HTMLSelectElement;
    fireEvent.change(select, { target: { value: "2" } });

    expect(onSelectTeam).toHaveBeenCalledWith(mockTeams[1]);
  });

  it("should display the selected team value", () => {
    const onSelectTeam = vi.fn();
    const selectedTeam = mockTeams[1];
    render(<TeamSelector teams={mockTeams} selectedTeam={selectedTeam} onSelectTeam={onSelectTeam} />);

    const select = screen.getByRole("combobox") as HTMLSelectElement;
    expect(select.value).toBe("2");
  });

  it("should display 'all' when no team is selected", () => {
    const onSelectTeam = vi.fn();
    render(<TeamSelector teams={mockTeams} selectedTeam={null} onSelectTeam={onSelectTeam} />);

    const select = screen.getByRole("combobox") as HTMLSelectElement;
    expect(select.value).toBe("all");
  });

  it("should render correctly with empty teams array", () => {
    const onSelectTeam = vi.fn();
    render(<TeamSelector teams={[]} selectedTeam={null} onSelectTeam={onSelectTeam} />);

    const select = screen.getByRole("combobox");
    expect(select).toBeInTheDocument();
    expect(screen.getByText("Toutes les équipes")).toBeInTheDocument();
  });
});
