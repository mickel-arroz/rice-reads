/*
 * Every scene is drawn on 200 × 300 and runs off the edges of the board. The
 * spine takes the first 16, so the middle of the board is at 108. The title is
 * set in the sky, above y 140, and the author on the dark ground, below y 254.
 *
 * Five inks: the cloth itself, its shade (`--shade`) and its light (`--tint`),
 * a second colour (`--second-ink`) and gold foil, kept for what shines.
 */
export const middle = 108;

export type Point = readonly [x: number, y: number];

export const round = (value: number) => Math.round(value * 10) / 10;
export const polar = ([x, y]: Point, radius: number, degrees: number): Point => {
  const angle = (degrees * Math.PI) / 180;
  return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
};
export const times = (count: number, draw: (index: number) => string) => Array.from({ length: count }, (_, index) => draw(index)).join("");
export const line = (from: Point, to: Point) => `M${from.map(round).join(" ")}L${to.map(round).join(" ")}`;

/** A leaf from its stem at `from`, `length` long, pointing to `degrees`. */
export function leaf(from: Point, length: number, degrees: number, width = 30): string {
  const points = [polar(from, length * 0.6, degrees - width), polar(from, length, degrees), polar(from, length * 0.6, degrees + width), from];
  const [a, tip, b, stem] = points.map((point) => point.map(round).join(" "));
  return `M${stem}Q${a} ${tip}Q${b} ${stem}Z`;
}

/** A four-pointed star. */
export function star([x, y]: Point, radius: number): string {
  const waist = radius * 0.18;
  return `M${x} ${y - radius}L${round(x + waist)} ${round(y - waist)}L${x + radius} ${y}L${round(x + waist)} ${round(y + waist)}L${x} ${y + radius}L${round(x - waist)} ${round(y + waist)}L${x - radius} ${y}L${round(x - waist)} ${round(y - waist)}Z`;
}

export function disc([x, y]: Point, radius: number): string {
  return `M${round(x - radius)} ${round(y)}a${radius} ${radius} 0 1 0 ${radius * 2} 0a${radius} ${radius} 0 1 0 ${-radius * 2} 0Z`;
}

export const Tint = ({ d }: { d: string }) => <path d={d} fill="var(--tint)" />;
export const Shade = ({ d }: { d: string }) => <path d={d} fill="var(--shade)" />;
export const SecondInk = ({ d }: { d: string }) => <path d={d} fill="var(--second-ink)" />;
export const Gold = ({ d }: { d: string }) => <path d={d} fill="var(--foil)" />;
export const GoldLine = ({ d, width = 1.2 }: { d: string; width?: number }) => (
  <path d={d} fill="none" stroke="var(--foil)" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
);

/** Stars around the title, never behind it. */
export const sky = [[30, 18, 5], [64, 12, 2.5], [104, 17, 3.5], [146, 11, 2.5], [184, 20, 5], [189, 74, 3], [25, 92, 3], [188, 128, 4], [28, 140, 2.5]]
  .map(([x, y, radius]) => star([x, y], radius))
  .join("");
