"use client";

import { BookCheck } from "lucide-react";
import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";
import { Toaster as Sonner } from "sonner";

/**
 * Where the app confirms that a change was saved. A toast is a slip of the
 * app's paper with the gilt ribbon bookmark of the navigation hanging from its
 * top edge: "this is where you are now". It never covers the corner's controls.
 */
export function Toaster() {
  const t = useTranslations("Shell");
  const { resolvedTheme } = useTheme();
  return (
    <Sonner
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      position="bottom-right"
      // Above the "back to top" button and, on a phone, also the bottom
      // navigation (4rem) and the home indicator.
      offset={{ bottom: "5rem", right: "1.5rem" }}
      mobileOffset={{ bottom: "calc(env(safe-area-inset-bottom) + 8.5rem)", left: "1rem", right: "1rem" }}
      containerAriaLabel={t("notifications")}
      icons={{ success: <BookCheck aria-hidden className="size-5 text-primary" /> }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            // Clicks go through it: it must never keep the user from a button underneath.
            "pointer-events-none! relative flex w-full items-center gap-3 rounded-lg border bg-popover py-3.5 pr-10 pl-4 text-popover-foreground shadow-book sm:w-[22rem] before:absolute before:top-0 before:right-4 before:h-3.5 before:w-3 before:bg-gilt before:[clip-path:polygon(0_0,100%_0,100%_100%,50%_65%,0_100%)]",
          title: "text-sm leading-snug font-medium text-pretty",
          icon: "shrink-0",
        },
      }}
    />
  );
}
