import { onlineManager, useQuery } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import { get } from "idb-keyval";
import { afterEach, describe, expect, it } from "vitest";

import { clearOfflineData } from "@/components/offline/offline-data";

import { QueryProvider } from "./query-provider";
import { QUERY_CACHE_KEY } from "./query-persistence";

function Shelf({ title }: { title?: string }) {
  const { data } = useQuery({
    queryKey: ["books", "list"],
    queryFn: async () => {
      if (!title) throw new Error("no network");
      return title;
    },
    retry: false,
  });
  return <p>shelf: {data ?? "empty"}</p>;
}

/** Opens the app as `userId` online, sees `title` and waits until it is saved on the device. */
async function visitOnline(userId: string, title: string) {
  const { unmount } = render(
    <QueryProvider userId={userId}>
      <Shelf title={title} />
    </QueryProvider>,
  );
  expect(await screen.findByText(`shelf: ${title}`)).toBeInTheDocument();
  await waitFor(async () => expect(JSON.stringify(await get(QUERY_CACHE_KEY))).toContain(title), {
    timeout: 3_000,
  });
  unmount();
}

/** Opens the app again as `userId`, now without a connection. */
function reopenOffline(userId: string) {
  act(() => onlineManager.setOnline(false));
  render(
    <QueryProvider userId={userId}>
      <Shelf />
    </QueryProvider>,
  );
}

afterEach(() => act(() => onlineManager.setOnline(true)));

describe("QueryProvider keeps the library on the device", () => {
  it("shows what was loaded last time when it opens without a connection", async () => {
    await visitOnline("ana", "Dune");
    reopenOffline("ana");
    expect(await screen.findByText("shelf: Dune")).toBeInTheDocument();
  });

  it("shows the saved library at once and refreshes it when it opens online, however recent", async () => {
    await visitOnline("fer", "Dune");
    render(
      <QueryProvider userId="fer">
        <Shelf title="Dune Messiah" />
      </QueryProvider>,
    );
    expect(await screen.findByText("shelf: Dune Messiah")).toBeInTheDocument();
  });

  it("never shows one user's library to another user of the device", async () => {
    await visitOnline("carla", "Rayuela");
    reopenOffline("dani");
    await act(() => new Promise((resolve) => setTimeout(resolve, 200)));
    expect(screen.getByText("shelf: empty")).toBeInTheDocument();
  });

  it("forgets the library when the user signs out", async () => {
    await visitOnline("eva", "Ficciones");
    await clearOfflineData();
    reopenOffline("eva");
    await act(() => new Promise((resolve) => setTimeout(resolve, 200)));
    expect(screen.getByText("shelf: empty")).toBeInTheDocument();
  });
});
