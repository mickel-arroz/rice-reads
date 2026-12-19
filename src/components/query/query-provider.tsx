"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";

import { makeQueryClient } from "./query-client";
import { syncAcrossTabs } from "./tab-sync";

/**
 * Gives the private pages the app's QueryClient (one per browser tab), kept in
 * step with the browser's other tabs.
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(makeQueryClient);
  useEffect(() => syncAcrossTabs(queryClient), [queryClient]);
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
