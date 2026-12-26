"use client";

import { ArrowUp } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * A small arrow in the bottom right corner, once the page has scrolled past a
 * screen, that goes back to the top. Focus goes with it, so the keyboard
 * doesn't stay behind on a button that disappears.
 */
export function BackToTop() {
  const t = useTranslations("Shell");
  const reducedMotion = useReducedMotion();
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const update = () => setShown(window.scrollY > window.innerHeight);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  function goToTop() {
    document.getElementById("content")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  }

  return (
    <Button
      variant="outline"
      size="icon-touch"
      aria-label={t("backToTop")}
      onClick={goToTop}
      className={cn(
        "fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-30 rounded-full bg-card shadow-book transition-[opacity,translate,visibility] duration-200 dark:bg-card md:right-6 md:bottom-6",
        !shown && "invisible translate-y-2 opacity-0",
      )}
    >
      <ArrowUp aria-hidden />
    </Button>
  );
}
