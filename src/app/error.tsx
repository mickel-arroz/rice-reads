"use client";

import type { ComponentProps } from "react";

import { UnexpectedError } from "@/components/layout/unexpected-error";

/** When the frame itself breaks (it reads the session), the notice stands alone. */
export default function RootError(props: ComponentProps<typeof UnexpectedError>) {
  return (
    <main className="px-4 pt-6 md:px-8 md:pt-10">
      <UnexpectedError {...props} />
    </main>
  );
}
