import type { CSSProperties } from "react";

/** Drawn on a 32 px square, each with its stem down. */
const shapes = {
  maple:
    "M16 2l2.6 5.2 3-1.6-.9 6.4 3.6-3.2.9 2.3 4.3-.7-1.9 4.3 2 1.3-6.6 5.4.8 2.5-6.9-1.1.3 7.2h-1.4l.3-7.2-6.9 1.1.8-2.5L3.4 16l2-1.3L3.5 10.4l4.3.7.9-2.3 3.6 3.2-.9-6.4 3 1.6z",
  oak: "M16 2c3 0 4 2.5 3 4.5 3-.8 5 1.7 3.5 4.5 3 0 4 3 1.5 5 2.5 1 2.5 4.5-.5 5.2-2.5.6-4.5.3-6.7 1.8L17 30h-2l.2-7c-2.2-1.5-4.2-1.2-6.7-1.8-3-.7-3-4.2-.5-5.2-2.5-2-1.5-5 1.5-5C8 8.2 10 5.7 13 6.5 12 4.5 13 2 16 2Z",
  beech: "M16 2c7.5 6 8.5 15.5.7 22.7L16.6 30h-1.2l-.1-5.3C7.5 17.5 8.5 8 16 2Z",
};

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

/** Autumn leaves falling in the wind over the page's ground, behind everything (styles in globals.css). */
export function FallingLeaves() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden print:hidden">
      {leaves.map(({ shape, style }, index) => (
        <span key={index} className={index < countOnMobile ? "leaf" : "leaf max-md:hidden"} style={style}>
          <svg viewBox="0 0 32 32">
            <path d={shapes[shape]} fill="currentColor" />
          </svg>
        </span>
      ))}
    </div>
  );
}
