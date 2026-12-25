import { useMutation, useQuery } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { QueryProvider } from "./query-provider";
import { TAB_SYNC_CHANNEL } from "./tab-sync";

/** Shows how many times the books were fetched, so a refetch is visible on screen. */
function FetchCounter() {
  const { data } = useQuery({
    queryKey: ["books", "list"],
    queryFn: () => {
      fetches += 1;
      return fetches;
    },
  });
  return <p>fetches: {data ?? "none"}</p>;
}

let fetches = 0;

/** A different user per render, so no test restores the cache another one saved. */
let users = 0;
const newUser = () => `user-${++users}`;

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
}

async function advance(ms: number) {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

beforeEach(() => {
  fetches = 0;
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  setVisibility("visible");
  vi.useRealTimers();
});

describe("QueryProvider keeps the data fresh", () => {
  it("refetches every 30 s while the tab is visible", async () => {
    render(<QueryProvider userId={newUser()}><FetchCounter /></QueryProvider>);
    expect(await screen.findByText("fetches: 1")).toBeInTheDocument();

    await advance(29_000);
    expect(screen.getByText("fetches: 1")).toBeInTheDocument();
    await advance(1_000);
    expect(screen.getByText("fetches: 2")).toBeInTheDocument();
  });

  it("doesn't poll while the tab is hidden", async () => {
    render(<QueryProvider userId={newUser()}><FetchCounter /></QueryProvider>);
    expect(await screen.findByText("fetches: 1")).toBeInTheDocument();

    setVisibility("hidden");
    await advance(90_000);
    expect(screen.getByText("fetches: 1")).toBeInTheDocument();
  });

  it("refetches as soon as the tab is visible again, however recent the data", async () => {
    render(<QueryProvider userId={newUser()}><FetchCounter /></QueryProvider>);
    expect(await screen.findByText("fetches: 1")).toBeInTheDocument();

    setVisibility("hidden");
    await advance(1_000);
    setVisibility("visible");
    expect(await screen.findByText("fetches: 2")).toBeInTheDocument();
  });

  it("refetches when the connection comes back", async () => {
    render(<QueryProvider userId={newUser()}><FetchCounter /></QueryProvider>);
    expect(await screen.findByText("fetches: 1")).toBeInTheDocument();

    act(() => window.dispatchEvent(new Event("offline")));
    await advance(1_000);
    act(() => window.dispatchEvent(new Event("online")));
    expect(await screen.findByText("fetches: 2")).toBeInTheDocument();
  });
});

describe("QueryProvider keeps the tabs of a device in step", () => {
  /** Stands in for another tab of the same browser. */
  let otherTab: BroadcastChannel;
  beforeEach(() => {
    otherTab = new BroadcastChannel(TAB_SYNC_CHANNEL);
  });
  afterEach(() => otherTab.close());

  function SaveButton() {
    const save = useMutation({
      mutationFn: async () => "saved",
      meta: { invalidates: [["books", "list"]] },
    });
    return <button onClick={() => save.mutate()}>{save.data ?? "save"}</button>;
  }

  it("tells the other tabs which data a mutation changed", async () => {
    const received = new Promise<unknown>((resolve) => {
      otherTab.onmessage = (event) => resolve(event.data);
    });
    render(<QueryProvider userId={newUser()}><SaveButton /></QueryProvider>);

    fireEvent.click(screen.getByRole("button", { name: "save" }));

    expect(await received).toEqual({ type: "invalidate", keys: [["books"]] });
  });

  it("refetches at once when another tab changed its data", async () => {
    render(<QueryProvider userId={newUser()}><FetchCounter /></QueryProvider>);
    expect(await screen.findByText("fetches: 1")).toBeInTheDocument();

    otherTab.postMessage({ type: "invalidate", keys: [["books"]] });

    expect(await screen.findByText("fetches: 2")).toBeInTheDocument();
  });

  it("ignores changes to other data", async () => {
    render(<QueryProvider userId={newUser()}><FetchCounter /></QueryProvider>);
    expect(await screen.findByText("fetches: 1")).toBeInTheDocument();

    otherTab.postMessage({ type: "invalidate", keys: [["collections"]] });
    await advance(1_000);

    expect(screen.getByText("fetches: 1")).toBeInTheDocument();
  });
});
