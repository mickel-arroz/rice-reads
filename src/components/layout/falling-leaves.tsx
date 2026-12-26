"use client";

import type { CSSProperties } from "react";

import { leafShapes } from "./leaf-shapes";
import type { LeavesMode } from "./leaves-cookie";
import { useLeavesMode } from "./use-leaves-mode";

const shapeNames = ["maple", "beech", "oak", "maple", "oak"] as const;
const colours = ["red", "ochre", "wine", "ochre", "red", "moss"] as const;

const count = 48;
/** Small screens show only the first ones: the same density on less ground. */
const countOnMobile = 20;

/**
 * The value of leaf `index` between `min` and `max`. Multiples of an irrational
 * `step` spread evenly without repeating, and are the same on the server and in the browser.
 */
const spread = (index: number, step: number, min: number, max: number) =>
  Math.round((min + (((index + 1) * step) % 1) * (max - min)) * 10) / 10;

const leaves = Array.from({ length: count }, (_, index) => {
  const fall = spread(index, 0.7548777, 18, 32);
  return {
    shape: shapeNames[index % shapeNames.length],
    style: {
      // Some enter before the left edge, for the wind to bring them in.
      "--x": `${spread(index, 0.6180339, -18, 98)}%`,
      "--size": `${spread(index, 0.4142135, 15, 27)}px`,
      "--fall": `${fall}s`,
      // Already under way when the page opens.
      "--delay": `-${spread(index, 0.5698402, 0, fall)}s`,
      "--sway": `${spread(index, 0.7320508, 2.4, 4.2)}s`,
      "--drift": `${spread(index, 0.2360679, 12, 36)}vw`,
      color: `var(--leaf-${colours[index % colours.length]})`,
    } as CSSProperties,
  };
});

/**
 * Autumn leaves falling in the wind over the page's ground, behind everything, or still in mid-air
 * or gone if the user prefers (styles in globals.css). A Client Component so the leaves travel once,
 * in the HTML, and not again in the page's data.
 */
export function FallingLeaves({ initially }: { initially: LeavesMode }) {
  const mode = useLeavesMode(initially);
  if (mode === "hidden") return null;
  return (
    <div
      aria-hidden
      data-leaves={mode}
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden print:hidden"
    >
      {leaves.map(({ shape, style }, index) => (
        <span key={index} className={index < countOnMobile ? "leaf" : "leaf max-md:hidden"} style={style}>
          {/* It sways, and not the svg inside: the graphics card can't move an svg on its own, and the page would be redrawn at every frame. */}
          <span>
            <svg viewBox="0 0 32 32">
              <path d={leafShapes[shape]} fill="currentColor" />
            </svg>
          </span>
        </span>
      ))}
    </div>
  );
}
