"use client";

import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { useEffect, useState, type ReactNode } from "react";

import { makeQueryClient } from "./query-client";
import { persistOptionsFor } from "./query-persistence";
import { syncAcrossTabs } from "./tab-sync";

/**
 * Gives the private pages the app's QueryClient (one per browser tab), kept in
 * step with the browser's other tabs and saved on the device for `userId`, so
 * the library opens offline (ADR 0005). Queries wait for the saved cache to be
 * restored before fetching; what was restored counts as stale, so it shows at
 * once and is refetched as soon as there is a connection (ADR 0004).
 */
export function QueryProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const [queryClient] = useState(makeQueryClient);
  const [persistOptions] = useState(() => persistOptionsFor(userId));
  useEffect(() => syncAcrossTabs(queryClient), [queryClient]);
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={persistOptions}
      onSuccess={() => queryClient.invalidateQueries({ refetchType: "none" })}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
