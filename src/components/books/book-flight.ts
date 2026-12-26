import { canMove, easePage } from "@/lib/motion";

/**
 * Opening a book takes its cover from the page to the panel, and closing it puts the cover back.
 * A copy of the cover flies over everything; the real ones never move. Without a cover in sight at
 * both ends, or with less motion, the panel just opens and closes.
 */

const panelSelector = '[data-slot="book-panel"]';
const coverOf = (id: string) => `[data-book-cover="${CSS.escape(id)}"]`;

/** The cover next to the link that opened the book: the same book can be twice on a page. */
let origin: HTMLElement | null = null;
/** The flight under way, if any. */
let flight: { copy: HTMLElement; end: () => void } | null = null;

/** Remembers which cover the book leaves from. */
export function rememberOrigin(link: HTMLElement, id: string): void {
  if (canMove()) origin = link.closest("article, section, li")?.querySelector<HTMLElement>(coverOf(id)) ?? null;
}

function coverOnPage(id: string): HTMLElement | null {
  if (origin?.isConnected && origin.dataset.bookCover === id) return origin;
  const covers = document.querySelectorAll<HTMLElement>(coverOf(id));
  return [...covers].find((cover) => !cover.closest(panelSelector)) ?? null;
}

const coverInPanel = (id: string) => document.querySelector<HTMLElement>(`${panelSelector} ${coverOf(id)}`);

/** From the page to where the panel's cover will be once the panel has slid in. */
export function flyToPanel(id: string): void {
  if (!canMove()) return;
  const from = coverOnPage(id);
  const to = coverInPanel(id);
  const panel = to?.closest(panelSelector);
  if (!from || !to || !panel) return;
  const rect = to.getBoundingClientRect();
  const slid = panel.getBoundingClientRect().right - document.documentElement.clientWidth;
  fly(to, from.getBoundingClientRect(), new DOMRect(rect.x - slid, rect.y, rect.width, rect.height), to, 440);
}

/** From the panel, about to slide out, back to its place on the page. */
export function flyHome(id: string): void {
  if (!canMove()) return;
  const from = coverInPanel(id);
  const to = coverOnPage(id);
  if (!from || !to) return flight?.end();
  fly(from, from.getBoundingClientRect(), to.getBoundingClientRect(), from, 300);
}

/** At least half of it on the screen. */
function inSight({ top, height }: DOMRect): boolean {
  const middle = top + height / 2;
  return height > 0 && middle > 0 && middle < window.innerHeight;
}

/** Flies a copy of `cover`, with `hidden` out of sight meanwhile. */
function fly(cover: HTMLElement, start: DOMRect, end: DOMRect, hidden: HTMLElement, duration: number) {
  // Turned back halfway, it leaves from where it is.
  const from = flight ? flight.copy.getBoundingClientRect() : start;
  flight?.end();
  if (!inSight(from) || !inSight(end)) return;

  const copy = cover.cloneNode(true) as HTMLElement;
  copy.removeAttribute("data-book-cover");
  copy.setAttribute("aria-hidden", "true");
  copy.dataset.bookFlight = "";
  copy.querySelectorAll("img").forEach((image) => {
    image.loading = "eager";
    image.decoding = "sync";
  });
  // Drawn at the larger size, so it is never blown up.
  const size = from.width > end.width ? from : end;
  Object.assign(copy.style, {
    position: "fixed",
    top: "0",
    left: "0",
    width: `${size.width}px`,
    height: `${size.height}px`,
    margin: "0",
    zIndex: "60",
    pointerEvents: "none",
    transformOrigin: "0 0",
    transition: "none",
    visibility: "visible",
  });
  const at = (rect: DOMRect) => ({
    transform: `translate(${rect.x}px, ${rect.y}px) scale(${rect.width / size.width}, ${rect.height / size.height})`,
  });
  document.body.append(copy);
  hidden.style.visibility = "hidden";

  const animation = copy.animate([at(from), at(end)], { duration, easing: easePage, fill: "both" });
  const current = {
    copy,
    end() {
      animation.cancel();
      copy.remove();
      hidden.style.visibility = "";
      if (flight === current) flight = null;
    },
  };
  flight = current;
  animation.onfinish = current.end;
}

/** A gleam of gilt crosses the covers of a book just read, as when a binding is stamped. */
export function gildCover(id: string): void {
  if (!canMove()) return;
  document.querySelectorAll<HTMLElement>(coverOf(id)).forEach((cover) => {
    const gleam = document.createElement("span");
    gleam.className = "gilding";
    gleam.addEventListener("animationend", () => gleam.remove());
    cover.append(gleam);
  });
}
