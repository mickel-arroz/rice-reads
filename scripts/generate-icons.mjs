// Draws the app icons from one SVG: `node scripts/generate-icons.mjs`.
// The output is committed; re-run only when the drawing changes.
import { writeFile } from "node:fs/promises";

import sharp from "sharp";

// Tela negra and Oro: --background of the dark theme and --action, with --foreground, --accent-foreground
// and --shelf (globals.css, src/lib/brand-colors.ts).
const night = "#100f0f";
const gold = "#eab54e";
const ivory = "#f6f0e6";
const paleGold = "#f5d089";
const shelf = "#4a3d2a";

/** The header's mark (`BrandMark` in app-shell.tsx), in the colours of the dark theme: three spines on a shelf. */
const glyph = `
  <rect x="4" y="7" width="5" height="16" rx="1" fill="${ivory}" fill-opacity=".7"/>
  <rect x="10.5" y="4" width="6" height="19" rx="1" fill="${gold}"/>
  <rect x="18" y="9" width="5" height="14" rx="1" transform="rotate(9 20.5 23)" fill="${paleGold}"/>
  <rect x="2" y="23.5" width="24" height="2" rx="1" fill="${shelf}"/>
`;

/** `scale` shrinks the glyph around the centre (maskable icons keep it in the safe zone). */
const svg = ({ rounded, scale = 1 }) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${rounded ? 112 : 0}" fill="${night}"/>
  <g transform="translate(256 256) scale(${13 * scale}) translate(-14 -14.75)">${glyph}</g>
</svg>`;

const png = (source, size, path) =>
  sharp(Buffer.from(source)).resize(size, size).png({ compressionLevel: 9 }).toFile(path);

/** An .ico file: a small directory followed by the PNG of each size. */
async function ico(source, sizes, path) {
  const images = await Promise.all(sizes.map((size) => sharp(Buffer.from(source)).resize(size, size).png().toBuffer()));
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  images.forEach((image, index) => {
    const entry = 6 + 16 * index;
    header.writeUInt8(sizes[index], entry);
    header.writeUInt8(sizes[index], entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(image.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += image.length;
  });
  await writeFile(path, Buffer.concat([header, ...images]));
}

await Promise.all([
  ico(svg({ rounded: true, scale: 1.15 }), [16, 32, 48], "src/app/favicon.ico"),
  png(svg({ rounded: true, scale: 1.15 }), 192, "public/icons/icon-192.png"),
  png(svg({ rounded: true, scale: 1.15 }), 512, "public/icons/icon-512.png"),
  png(svg({ rounded: false, scale: 0.95 }), 512, "public/icons/icon-maskable-512.png"),
  // iOS rounds the corners itself.
  png(svg({ rounded: false, scale: 1.05 }), 180, "src/app/apple-icon.png"),
  writeFile("src/app/icon.svg", svg({ rounded: true, scale: 1.15 }).trim() + "\n"),
]);
