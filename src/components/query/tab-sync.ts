import type { QueryClient, QueryKey } from "@tanstack/react-query";
import { z } from "zod";

/** The `BroadcastChannel` the tabs of one browser share (same origin only). */
export const TAB_SYNC_CHANNEL = "rice-reads-sync";

/** "Data under these keys changed on the server": the other tabs refetch it. */
const tabSyncMessage = z.object({ type: z.literal("invalidate"), keys: z.array(z.array(z.unknown())) });
type TabSyncMessage = z.infer<typeof tabSyncMessage>;

/**
 * Keeps this tab in step with the browser's other tabs (ADR 0004): after a
 * mutation succeeds here, the other tabs refetch the data it touched at once,
 * without waiting for their next poll.
 *
 * A mutation announces the domain of each key in its `meta.invalidates` (the
 * key's first segment, e.g. `["books"]`), not the exact keys: this tab may
 * have updated its own copy of a detail with `setQueryData`, but the other
 * tabs only hold the old one. Returns the function that disconnects it.
 */
export function syncAcrossTabs(queryClient: QueryClient): () => void {
  if (typeof BroadcastChannel === "undefined") return () => {};
  const channel = new BroadcastChannel(TAB_SYNC_CHANNEL);

  channel.onmessage = ({ data }: MessageEvent<unknown>) => {
    const message = tabSyncMessage.safeParse(data);
    if (!message.success) return;
    for (const queryKey of message.data.keys) void queryClient.invalidateQueries({ queryKey });
  };

  const unsubscribe = queryClient.getMutationCache().subscribe((event) => {
    if (event.type !== "updated" || event.action.type !== "success") return;
    const keys = domainsOf(event.mutation.meta?.invalidates ?? []);
    if (keys.length > 0) channel.postMessage({ type: "invalidate", keys } satisfies TabSyncMessage);
  });

  return () => {
    unsubscribe();
    channel.close();
  };
}

/** The distinct first segments of `keys`, each as a key of its own. */
function domainsOf(keys: readonly QueryKey[]): TabSyncMessage["keys"] {
  const domains = new Set(keys.filter((key) => key.length > 0).map((key) => key[0]));
  return [...domains].map((domain) => [domain]);
}
