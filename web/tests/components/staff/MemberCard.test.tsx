import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemberCard } from "~/components/staff/MemberCard";

describe("MemberCard", () => {
  const mockUser = {
    id: 1,
    firstName: "Jean",
    lastName: "Dupont",
    email: "jean.dupont@example.com",
    phone: "0123456789",
    address: "1 rue de la Paix, Strasbourg",
  };

  it("should render user name in uppercase lastname format", () => {
    render(<MemberCard user={mockUser} teamId={10} onRemove={vi.fn()} />);

    expect(screen.getByText(/DUPONT Jean/)).toBeInTheDocument();
  });

  it("should render email with emoji", () => {
    const { container } = render(
      <MemberCard user={mockUser} teamId={10} onRemove={vi.fn()} />
    );

    expect(container.textContent).toContain(mockUser.email);
    expect(container.textContent).toContain("✉️");
  });

  it("should render phone with emoji", () => {
    const { container } = render(
      <MemberCard user={mockUser} teamId={10} onRemove={vi.fn()} />
    );

    expect(container.textContent).toContain(mockUser.phone);
    expect(container.textContent).toContain("📞");
  });

  it("should render address with emoji", () => {
    const { container } = render(
      <MemberCard user={mockUser} teamId={10} onRemove={vi.fn()} />
    );

    expect(container.textContent).toContain(mockUser.address);
    expect(container.textContent).toContain("📍");
  });

  it("should show placeholder when email is missing", () => {
    const userWithoutEmail = { ...mockUser, email: undefined };
    render(
      <MemberCard user={userWithoutEmail} teamId={10} onRemove={vi.fn()} />
    );

    expect(screen.getByText(/Non renseigné/)).toBeInTheDocument();
  });

  it("should show placeholder when phone is missing", () => {
    const userWithoutPhone = { ...mockUser, phone: undefined };
    render(
      <MemberCard user={userWithoutPhone} teamId={10} onRemove={vi.fn()} />
    );

    expect(screen.getByText(/Non renseigné/)).toBeInTheDocument();
  });

  it("should show placeholder when address is missing", () => {
    const userWithoutAddress = { ...mockUser, address: undefined };
    render(
      <MemberCard user={userWithoutAddress} teamId={10} onRemove={vi.fn()} />
    );

    expect(screen.getByText(/Non renseignée/)).toBeInTheDocument();
  });

  it("should show remove button on hover", () => {
    const { container } = render(
      <MemberCard user={mockUser} teamId={10} onRemove={vi.fn()} />
    );

    const card = container.firstChild as HTMLElement;

    // Initially, no remove button
    expect(screen.queryByTitle("Retirer de l'équipe")).not.toBeInTheDocument();

    // Hover over card
    fireEvent.mouseEnter(card);

    // Remove button should appear
    expect(screen.getByTitle("Retirer de l'équipe")).toBeInTheDocument();
  });

  it("should hide remove button when not hovering", () => {
    const { container } = render(
      <MemberCard user={mockUser} teamId={10} onRemove={vi.fn()} />
    );

    const card = container.firstChild as HTMLElement;

    // Hover to show button
    fireEvent.mouseEnter(card);
    expect(screen.getByTitle("Retirer de l'équipe")).toBeInTheDocument();

    // Unhover
    fireEvent.mouseLeave(card);

    // Button should be hidden
    expect(screen.queryByTitle("Retirer de l'équipe")).not.toBeInTheDocument();
  });

  it("should call onRemove with teamId and userId when remove button clicked", () => {
    const onRemove = vi.fn();
    const { container } = render(
      <MemberCard user={mockUser} teamId={99} onRemove={onRemove} />
    );

    const card = container.firstChild as HTMLElement;
    fireEvent.mouseEnter(card);

    const removeButton = screen.getByTitle("Retirer de l'équipe");
    fireEvent.click(removeButton);

    expect(onRemove).toHaveBeenCalledWith(99, 1);
  });

  it("should display X symbol in remove button", () => {
    const { container } = render(
      <MemberCard user={mockUser} teamId={10} onRemove={vi.fn()} />
    );

    const card = container.firstChild as HTMLElement;
    fireEvent.mouseEnter(card);

    const removeButton = screen.getByTitle("Retirer de l'équipe");
    expect(removeButton.textContent).toBe("✕");
  });

  it("should have correct background color", () => {
    const { container } = render(
      <MemberCard user={mockUser} teamId={10} onRemove={vi.fn()} />
    );

    const card = container.firstChild as HTMLElement;
    expect(card).toHaveStyle({
      backgroundColor: "#f9f9f9",
    });
  });

  it("should change remove button background on mouse enter", () => {
    const { container } = render(
      <MemberCard user={mockUser} teamId={10} onRemove={vi.fn()} />
    );

    const card = container.firstChild as HTMLElement;
    fireEvent.mouseEnter(card);

    const removeButton = screen.getByTitle("Retirer de l'équipe");
    fireEvent.mouseEnter(removeButton);

    expect(removeButton.style.backgroundColor).toBe("rgba(255, 0, 0, 0.2)");
  });

  it("should restore remove button background on mouse leave", () => {
    const { container } = render(
      <MemberCard user={mockUser} teamId={10} onRemove={vi.fn()} />
    );

    const card = container.firstChild as HTMLElement;
    fireEvent.mouseEnter(card);

    const removeButton = screen.getByTitle("Retirer de l'équipe");
    fireEvent.mouseEnter(removeButton);
    fireEvent.mouseLeave(removeButton);

    expect(removeButton.style.backgroundColor).toBe("rgba(0, 0, 0, 0.1)");
  });
});
