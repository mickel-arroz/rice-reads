import { onlineManager } from "@tanstack/react-query";
import { act, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Button } from "@/components/ui/button";
import { renderWithIntl } from "@test/render-with-intl";

import { OfflineNotice } from "./offline-notice";
import { RequiresConnectionLink, useOfflineGuard } from "./offline-guard";

function SaveButton() {
  const { offline, offlineProps } = useOfflineGuard();
  return (
    <Button disabled={offline} {...offlineProps}>
      Guardar
    </Button>
  );
}

function goOffline() {
  act(() => window.dispatchEvent(new Event("offline")));
}
function goOnline() {
  act(() => window.dispatchEvent(new Event("online")));
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  act(() => onlineManager.setOnline(true));
});

describe("offline, the app is read-only", () => {
  it("lets the user edit while online, with no notice", () => {
    renderWithIntl(
      <>
        <OfflineNotice />
        <SaveButton />
      </>,
    );
    expect(screen.getByRole("button", { name: "Guardar" })).toBeEnabled();
    expect(screen.queryByText(/sin conexión/i)).not.toBeInTheDocument();
  });

  it("disables edits and explains why when the connection drops", () => {
    renderWithIntl(
      <>
        <OfflineNotice />
        <SaveButton />
      </>,
    );
    goOffline();

    const save = screen.getByRole("button", { name: "Guardar" });
    expect(save).toBeDisabled();
    expect(save).toHaveAccessibleDescription(/sin conexión/i);
    expect(screen.getByRole("status")).toHaveTextContent(/sin conexión/i);
  });

  it("starts read-only when the page opens without a connection", () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    renderWithIntl(<SaveButton />);
    expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
  });

  it("turns a link to a form into a disabled control while offline", () => {
    renderWithIntl(<RequiresConnectionLink href="/library/new">Añadir libro</RequiresConnectionLink>);
    expect(screen.getByRole("link", { name: "Añadir libro" })).toHaveAttribute("href", "/library/new");

    goOffline();
    const link = screen.getByRole("link", { name: "Añadir libro" });
    expect(link).not.toHaveAttribute("href");
    expect(link).toHaveAttribute("aria-disabled", "true");
  });

  it("re-enables edits and says so briefly once the connection is back", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderWithIntl(
      <>
        <OfflineNotice />
        <SaveButton />
      </>,
    );
    goOffline();
    goOnline();

    expect(screen.getByRole("button", { name: "Guardar" })).toBeEnabled();
    expect(screen.getByRole("status")).toHaveTextContent(/conexión recuperada/i);

    await act(() => vi.advanceTimersByTimeAsync(5_000));
    expect(screen.queryByText(/conexión recuperada/i)).not.toBeInTheDocument();
  });
});
