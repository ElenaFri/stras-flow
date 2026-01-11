import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { CreateTeamModal } from "~/components/staff/CreateTeamModal";
import { mockToast } from "../../testHelpers/toastHelpers";

// Mock fetch
global.fetch = vi.fn();

describe("CreateTeamModal", () => {
  const mockOnClose = vi.fn();
  const mockOnSuccess = vi.fn();
  const eventId = 123;

  beforeEach(() => {
    vi.clearAllMocks();
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({}),
    });
  });

  it("affiche le modal avec le titre correct", () => {
    render(
      <CreateTeamModal
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
        eventId={eventId}
      />
    );

    expect(screen.getByText("Nouvelle équipe")).toBeInTheDocument();
  });

  it("affiche le champ nom de l'équipe", () => {
    render(
      <CreateTeamModal
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
        eventId={eventId}
      />
    );

    expect(screen.getByText(/Nom de l'équipe/)).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText(/Ex: Alpha, Bravo, Charlie, Delta.../)
    ).toBeInTheDocument();
  });

  it("affiche les boutons Annuler et Créer", () => {
    render(
      <CreateTeamModal
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
        eventId={eventId}
      />
    );

    expect(screen.getByText("Annuler")).toBeInTheDocument();
    expect(screen.getByText("Créer l'équipe")).toBeInTheDocument();
  });

  it("appelle onClose quand on clique sur Annuler", () => {
    render(
      <CreateTeamModal
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
        eventId={eventId}
      />
    );

    fireEvent.click(screen.getByText("Annuler"));
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("ne permet pas la soumission si le nom est vide (champ required)", () => {
    render(
      <CreateTeamModal
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
        eventId={eventId}
      />
    );

    const input = screen.getByPlaceholderText(/Ex: Alpha, Bravo, Charlie, Delta.../);
    expect(input).toHaveAttribute("required");
  });

  it("soumet les données correctement", async () => {
    render(
      <CreateTeamModal
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
        eventId={eventId}
      />
    );

    const input = screen.getByPlaceholderText(/Ex: Alpha, Bravo, Charlie, Delta.../);
    fireEvent.change(input, { target: { value: "Équipe Alpha" } });
    fireEvent.click(screen.getByText("Créer l'équipe"));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/teams"),
        expect.objectContaining({
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "Équipe Alpha",
            eventId: eventId,
          }),
        })
      );
    });
  });

  it("appelle onSuccess en cas de succès", async () => {
    render(
      <CreateTeamModal
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
        eventId={eventId}
      />
    );

    const input = screen.getByPlaceholderText(/Ex: Alpha, Bravo, Charlie, Delta.../);
    fireEvent.change(input, { target: { value: "Équipe Beta" } });
    fireEvent.click(screen.getByText("Créer l'équipe"));

    await waitFor(() => {
      expect(mockOnSuccess).toHaveBeenCalledTimes(1);
    });
  });

  it("affiche une erreur en cas d'échec de la requête", async () => {
    const { toastSpy, cleanup } = mockToast();
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
    });

    render(
      <CreateTeamModal
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
        eventId={eventId}
      />
    );

    const input = screen.getByPlaceholderText(/Ex: Alpha, Bravo, Charlie, Delta.../);
    fireEvent.change(input, { target: { value: "Équipe Gamma" } });
    fireEvent.click(screen.getByText("Créer l'équipe"));

    await waitFor(() => {
      expect(toastSpy).toHaveBeenCalledWith(
        "Erreur lors de la création de l'équipe",
        "error"
      );
    });
    
    cleanup();
  });

  it("affiche une erreur en cas d'exception réseau", async () => {
    const { toastSpy, cleanup } = mockToast();
    (global.fetch as any).mockRejectedValueOnce(new Error("Network error"));

    render(
      <CreateTeamModal
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
        eventId={eventId}
      />
    );

    const input = screen.getByPlaceholderText(/Ex: Alpha, Bravo, Charlie, Delta.../);
    fireEvent.change(input, { target: { value: "Équipe Delta" } });
    fireEvent.click(screen.getByText("Créer l'équipe"));

    await waitFor(() => {
      expect(toastSpy).toHaveBeenCalledWith(
        "Erreur lors de la création de l'équipe",
        "error"
      );
    });
    
    cleanup();
  });

  it("désactive les boutons pendant la soumission", async () => {
    let resolvePromise: any;
    const fetchPromise = new Promise((resolve) => {
      resolvePromise = resolve;
    });
    (global.fetch as any).mockReturnValueOnce(fetchPromise);

    render(
      <CreateTeamModal
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
        eventId={eventId}
      />
    );

    const input = screen.getByPlaceholderText(/Ex: Alpha, Bravo, Charlie, Delta.../);
    fireEvent.change(input, { target: { value: "Équipe Test" } });
    fireEvent.click(screen.getByText("Créer l'équipe"));

    await waitFor(() => {
      expect(screen.getByText("Création...")).toBeInTheDocument();
    });

    const cancelButton = screen.getByText("Annuler");
    expect(cancelButton).toBeDisabled();

    resolvePromise({ ok: true, json: async () => ({}) });
  });

  it("trim le nom de l'équipe avant soumission", async () => {
    render(
      <CreateTeamModal
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
        eventId={eventId}
      />
    );

    const input = screen.getByPlaceholderText(/Ex: Alpha, Bravo, Charlie, Delta.../);
    fireEvent.change(input, { target: { value: "  Équipe Spaced  " } });
    fireEvent.click(screen.getByText("Créer l'équipe"));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          body: JSON.stringify({
            name: "Équipe Spaced",
            eventId: eventId,
          }),
        })
      );
    });
  });

  it("utilise le bon eventId", async () => {
    const customEventId = 456;
    render(
      <CreateTeamModal
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
        eventId={customEventId}
      />
    );

    const input = screen.getByPlaceholderText(/Ex: Alpha, Bravo, Charlie, Delta.../);
    fireEvent.change(input, { target: { value: "Équipe Test" } });
    fireEvent.click(screen.getByText("Créer l'équipe"));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          body: JSON.stringify({
            name: "Équipe Test",
            eventId: customEventId,
          }),
        })
      );
    });
  });
});
