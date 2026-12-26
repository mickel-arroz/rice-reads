/** Whatever drops down from a control (a panel, a menu, a list): the app's paper, over the page. */
export const popupClass =
  "origin-(--transform-origin) rounded-2xl border bg-popover text-popover-foreground shadow-book outline-none transition-[opacity,scale] duration-150 data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0";

/** One choice in a menu or a list. */
export const popupItemClass =
  "flex min-h-11 cursor-pointer items-center justify-between gap-6 rounded-lg px-3 outline-none data-highlighted:bg-muted";
