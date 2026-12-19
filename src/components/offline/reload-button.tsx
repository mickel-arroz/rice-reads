"use client";

import { RotateCw } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

/** Loads the current address again (the offline page stands in for it). */
export function ReloadButton({ children }: { children: ReactNode }) {
  return (
    <Button variant="outline" size="touch" onClick={() => window.location.reload()}>
      <RotateCw aria-hidden />
      {children}
    </Button>
  );
}
