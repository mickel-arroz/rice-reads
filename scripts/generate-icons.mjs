// Draws the app icons from one SVG: `node scripts/generate-icons.mjs`.
// The output is committed; re-run only when the drawing changes.
import { writeFile } from "node:fs/promises";

import sharp from "sharp";

// Cianotipo and Papel: --primary and --background of the light theme (globals.css, src/lib/brand-colors.ts).
const cyan = "#0a6a86";
const paper = "#f3f8f8";

/** An open book seen from above, with a grain of rice cut out of a page. */
const glyph = `
  <path fill="${paper}" d="M250 196C214 176 176 170 136 178V332C176 324 214 328 250 348Z"/>
  <path fill="${paper}" d="M262 196C298 176 336 170 376 178V332C336 324 298 328 262 348Z"/>
  <path fill="${cyan}" d="M0 -34C17 -20 17 20 0 34C-17 20 -17 -20 0 -34Z" transform="translate(318 258) rotate(-28)"/>
`;

/** `scale` shrinks the glyph around the centre (maskable icons keep it in the safe zone). */
const svg = ({ rounded, scale = 1 }) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${rounded ? 112 : 0}" fill="${cyan}"/>
  <g transform="translate(256 262) scale(${scale}) translate(-256 -262)">${glyph}</g>
</svg>`;

const png = (source, size, path) =>
  sharp(Buffer.from(source)).resize(size, size).png({ compressionLevel: 9 }).toFile(path);

await Promise.all([
  png(svg({ rounded: true, scale: 1.15 }), 192, "public/icons/icon-192.png"),
  png(svg({ rounded: true, scale: 1.15 }), 512, "public/icons/icon-512.png"),
  png(svg({ rounded: false, scale: 0.95 }), 512, "public/icons/icon-maskable-512.png"),
  // iOS rounds the corners itself.
  png(svg({ rounded: false, scale: 1.05 }), 180, "src/app/apple-icon.png"),
  writeFile("src/app/icon.svg", svg({ rounded: true, scale: 1.15 }).trim() + "\n"),
]);
