import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import LogoutButton from "./LogoutButton";

const mockUseFormStatus = vi.fn();

vi.mock("react-dom", async () => {
  const actual = await vi.importActual<typeof import("react-dom")>("react-dom");
  return {
    ...actual,
    useFormStatus: () => mockUseFormStatus(),
  };
});

describe("LogoutButton", () => {
  it("renders 'Keluar' when not pending", () => {
    mockUseFormStatus.mockReturnValue({ pending: false });
    render(<LogoutButton />);
    const button = screen.getByRole("button", { name: /keluar/i });
    expect(button).toBeEnabled();
    expect(button).toHaveTextContent("Keluar");
  });

  it("disables button and shows 'Keluar...' when pending", () => {
    mockUseFormStatus.mockReturnValue({ pending: true });
    render(<LogoutButton />);
    const button = screen.getByRole("button", { name: /keluar/i });
    expect(button).toBeDisabled();
    expect(button).toHaveTextContent("Keluar...");
  });
});
