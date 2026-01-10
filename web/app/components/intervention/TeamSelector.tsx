import type { FC } from "react";

interface Team {
  id: number;
  name: string;
  eventId?: number;
}

interface TeamSelectorProps {
  teams: Team[];
  selectedTeam: Team | null;
  onSelectTeam: (team: Team | null) => void;
}

export const TeamSelector: FC<TeamSelectorProps> = ({
  teams,
  selectedTeam,
  onSelectTeam,
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (value === "all") {
      onSelectTeam(null);
    } else {
      const teamId = parseInt(value, 10);
      const team = teams.find(t => t.id === teamId);
      onSelectTeam(team || null);
    }
  };

  return (
    <select
      value={selectedTeam?.id?.toString() || "all"}
      onChange={handleChange}
      style={{
        padding: "0.75rem",
        fontSize: "1rem",
        borderRadius: "6px",
        border: "2px solid #333",
        backgroundColor: "white",
        color: "#000",
        cursor: "pointer",
        minWidth: "200px",
        fontWeight: 500,
      }}
    >
      <option value="all">Toutes les équipes</option>
      {teams.map((team) => (
        <option key={team.id} value={team.id} style={{ color: "#000", backgroundColor: "white" }}>
          {team.name}
        </option>
      ))}
    </select>
  );
};
