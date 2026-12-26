import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithIntl } from "@test/render-with-intl";

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  clearOfflineData: vi.fn(async () => {}),
  replace: vi.fn(),
  refresh: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock("@/lib/auth-client", () => ({ authClient: { signOut: mocks.signOut } }));
vi.mock("@/components/offline/offline-data", () => ({ clearOfflineData: mocks.clearOfflineData }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace, refresh: mocks.refresh }) }));
vi.mock("sonner", () => ({ toast: { error: mocks.toastError, success: mocks.toastSuccess } }));

const { SignOutButton } = await import("./sign-out-button");

beforeEach(() => vi.clearAllMocks());

describe("SignOutButton", () => {
  it("ends the session, then wipes the device's offline data and leaves", async () => {
    mocks.signOut.mockResolvedValue({ data: { success: true }, error: null });
    renderWithIntl(<SignOutButton />);

    fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/"));
    expect(mocks.clearOfflineData).toHaveBeenCalled();
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Sesión cerrada.");
    expect(mocks.signOut.mock.invocationCallOrder[0]).toBeLessThan(mocks.clearOfflineData.mock.invocationCallOrder[0]);
  });

  it("keeps the session and the offline data when signing out fails, and can try again", async () => {
    mocks.signOut.mockResolvedValue({ data: null, error: { status: 0, message: "network" } });
    renderWithIntl(<SignOutButton />);
    const button = screen.getByRole("button", { name: "Cerrar sesión" });

    fireEvent.click(button);

    await waitFor(() => expect(mocks.toastError).toHaveBeenCalledWith(expect.stringMatching(/No se pudo cerrar la sesión/)));
    expect(mocks.clearOfflineData).not.toHaveBeenCalled();
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(button).toBeEnabled();
  });

  it("recovers when signing out throws", async () => {
    mocks.signOut.mockRejectedValue(new TypeError("Failed to fetch"));
    renderWithIntl(<SignOutButton />);
    const button = screen.getByRole("button", { name: "Cerrar sesión" });

    fireEvent.click(button);

    await waitFor(() => expect(mocks.toastError).toHaveBeenCalled());
    expect(button).toBeEnabled();
  });
});
