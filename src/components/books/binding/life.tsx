import { SecondInk, Gold, GoldLine, Shade, Tint, disc, leaf, line, middle, polar, round, sky, star, times, type Point } from "./inks";

/* Living things, and what keeps a reader company. */

const pine = (x: number, top: number, bottom: number, spread: number) => {
  const height = bottom - top;
  const tiers = [0.36, 0.66, 1];
  const right = tiers.map((share, index) => `L${round(x + spread * share)} ${round(top + height * share)}L${round(x + spread * share * (index === 2 ? 0.2 : 0.5))} ${round(top + height * share)}`).join("");
  const leftSide = [...tiers].reverse().map((share, index) => `L${round(x - spread * share * (index === 0 ? 0.2 : 0.5))} ${round(top + height * share)}L${round(x - spread * share)} ${round(top + height * share)}`).join("");
  return `M${x} ${top}${right}${leftSide}Z`;
};

/** A forest at night, and a tent lit among the trees. */
export const forest = (
  <>
    <Gold d={sky} />
    <Gold d={disc([middle, 184], 24)} />
    <Tint d={[[24, 176], [44, 166], [66, 180], [86, 188], [130, 186], [150, 172], [172, 164], [194, 178]].map(([x, top]) => pine(x, top, 250, 15)).join("")} />
    <Shade d={[[32, 186], [58, 198], [160, 196], [186, 184], [80, 214], [138, 212]].map(([x, top]) => pine(x, top, 266, 19)).join("") + "M16 252Q108 236 200 252V300H16Z"} />
    <GoldLine d={[[32, 186], [58, 198], [160, 196], [186, 184]].map(([x, top]) => times(4, (index) => `M${x} ${top + 14 + index * 15}l${-5 - index * 2.5} ${6 + index}M${x} ${top + 14 + index * 15}l${5 + index * 2.5} ${6 + index}`)).join("")} width={0.8} />
    <SecondInk d="M106 252L108 236L110 252ZM100 252H116L112 246H104Z" />
  </>
);


/** Half of the moth, mirrored for the other. */
const wing = (
  <>
    <Tint d="M0 -20C14 -44 40 -52 66 -46C68 -26 54 -6 30 0C44 6 46 22 34 38C18 34 6 20 0 4Z" />
    <SecondInk d="M12 -18C24 -34 38 -40 56 -39C54 -26 44 -14 26 -8ZM8 6C20 6 30 12 30 28C20 24 12 16 8 6Z" />
    <Gold d={disc([42, -28], 6.5)} />
    <Shade d={disc([42, -28], 3)} />
    <GoldLine d="M0 -20C14 -44 40 -52 66 -46C68 -26 54 -6 30 0C44 6 46 22 34 38C18 34 6 20 0 4M4 -14L30 -20M4 -8L28 -3M6 8L28 32M2 -26C4 -38 12 -44 20 -44" width={1} />
  </>
);

/** A moth over evening primroses. */
export const moth = (
  <>
    <Shade d="M16 262Q108 244 200 262V300H16Z" />
    <Gold d={[40, 60, 156, 176].map((x, index) => { const inwards = index < 2 ? 1 : -1; const top = index % 3 === 0 ? 226 : 240; return leaf([x, top + 14], 11, -90 + 45 * inwards) + leaf([x, top + 22], 11, -90 - 45 * inwards) + leaf([x, top], 10, -90) + leaf([x, top], 9, -140) + leaf([x, top], 9, -40); }).join("")} />
    <GoldLine d="M40 226V266M60 240V262M156 240V262M176 226V266" />
    <g transform="translate(108 204)">
      {wing}
      <g transform="scale(-1 1)">{wing}</g>
      <Gold d="M0 -30C5 -28 5 -18 4 -10C4 6 3 18 0 28C-3 18 -4 6 -4 -10C-5 -18 -5 -28 0 -30Z" />
    </g>
  </>
);


/** Three flowers of a garden seen from the ground. */
const flower = (at: Point, size: number) => ({
  petals: times(10, (index) => leaf(at, size, index * 36, 20)),
  heart: disc(at, round(size * 0.27)),
});
const blooms = [flower([middle, 176], 24), flower([54, 200], 18), flower([162, 200], 18)];
export const garden = (
  <>
    <Tint d={times(9, (index) => leaf([24 + index * 21, 276], 48 + (index % 3) * 16, -104 + (index % 4) * 9, 13))} />
    <GoldLine d="M108 190V264M54 212C54 234 62 250 68 264M162 212C162 234 154 250 148 264" width={1.5} />
    <Gold d={leaf([108, 236], 28, -145) + leaf([108, 236], 28, -35) + leaf([108, 218], 20, -148) + leaf([108, 218], 20, -32) + leaf([57, 236], 20, -150) + leaf([59, 242], 20, -30) + leaf([159, 236], 20, -30) + leaf([157, 242], 20, -150)} />
    <SecondInk d={blooms.map(({ petals }) => petals).join("")} />
    <Gold d={blooms.map(({ heart }) => heart).join("")} />
    <GoldLine d={blooms.map(({ petals }) => petals).join("")} width={0.6} />
    <Shade d="M16 258Q62 246 108 256T200 254V300H16Z" />
  </>
);


/** A candle on a pile of books. */
export const candle = (
  <>
    <Tint d={disc([middle, 183], 34)} />
    <GoldLine d={times(16, (index) => line(polar([middle, 183], 38, index * 22.5), polar([middle, 183], index % 2 ? 42 : 47, index * 22.5)))} />
    <Gold d="M108 158C117 170 119 176 117 182C115 189 101 189 99 182C97 176 101 168 108 158Z" />
    <SecondInk d="M108 171C112 177 112 184 108 185C104 184 104 177 108 171Z" />
    <Shade d="M101 191H115V220H101Z" />
    <GoldLine d="M108 185V191M101 191H115V220H101Z" width={1} />
    <SecondInk d="M70 220H142V231H70Z" />
    <Tint d="M60 231H150V243H60Z" />
    <SecondInk d="M52 243H160V256H52Z" />
    <GoldLine d="M70 220H142V231H70ZM60 231H150V243H60ZM52 243H160V256H52ZM78 220V231M83 220V231M138 231V243M143 231V243M62 243V256M68 243V256M144 243V256M150 243V256" width={1} />
    <Shade d="M16 256H200V300H16Z" />
    <GoldLine d="M16 256H200" />
  </>
);


const feathers = (rows: number) =>
  times(rows, (row) => {
    const count = 5 - (row > 2 ? row - 2 : 0);
    return times(count, (index) => `M${108 - count * 4 + index * 8} ${192 + row * 7}q4 6 8 0`);
  });

/** An owl awake on its branch. */
export const owl = (
  <>
    <Gold d={sky} />
    <SecondInk d={disc([middle, 188], 43)} />
    <Tint d="M85 172C82 162 83 154 85 148C93 155 100 157 108 157S123 155 131 148C133 154 134 162 131 172C141 192 137 222 108 236C79 222 75 192 85 172Z" />
    <Shade d="M84 178C72 198 78 222 100 233C90 216 86 198 88 182ZM132 178C144 198 138 222 116 233C126 216 130 198 128 182Z" />
    <GoldLine d={"M85 172C82 162 83 154 85 148C93 155 100 157 108 157S123 155 131 148C133 154 134 162 131 172C141 192 137 222 108 236C79 222 75 192 85 172ZM88 182C86 198 90 216 100 233M128 182C130 198 126 216 116 233M82 196C82 206 86 216 92 223M134 196C134 206 130 216 124 223M88 158L104 168M128 158L112 168" + feathers(5)} width={0.9} />
    <Gold d={disc([97, 175], 10.5) + disc([119, 175], 10.5)} />
    <Shade d={disc([97, 175], 6.5) + disc([119, 175], 6.5)} />
    <Gold d={disc([99, 173], 1.8) + disc([121, 173], 1.8)} />
    <SecondInk d="M108 178L112 183L108 191L104 183Z" />
    <Shade d="M16 236C52 230 92 242 130 236S180 226 200 228V235C176 234 160 242 130 244S52 240 16 245Z" />
    <GoldLine d="M16 236C52 230 92 242 130 236S180 226 200 228M16 245C52 240 100 246 130 244S176 234 200 235M98 233V241M102 233V242M114 233V242M118 233V241" width={1} />
    <Gold d={leaf([40, 235], 14, -60) + leaf([48, 236], 12, -20) + leaf([34, 243], 13, 70) + leaf([162, 233], 14, -110) + leaf([170, 231], 13, -65) + leaf([158, 241], 13, 60)} />
    <Shade d="M16 258Q108 250 200 258V300H16Z" />
  </>
);

/** A cat at the window, looking at the moon. */
export const cat = (
  <>
    <Tint d="M58 250V192A50 46 0 0 1 158 192V250Z" />
    <Gold d={disc([134, 178], 12) + star([84, 172], 4) + star([98, 160], 2.5) + star([74, 194], 2.5) + star([146, 206], 3)} />
    <GoldLine d="M58 250V192A50 46 0 0 1 158 192V250M62 250V192A46 42 0 0 1 154 192V250M108 150V186M62 206H92M124 206H154" width={1} />
    <SecondInk d="M50 146C66 150 74 166 66 190C62 204 56 212 54 250H40V146ZM166 146C150 150 142 166 150 190C154 204 160 212 162 250H176V146Z" />
    <GoldLine d="M50 146C66 150 74 166 66 190C62 204 56 212 54 250M166 146C150 150 142 166 150 190C154 204 160 212 162 250M47 152C54 170 52 196 47 214M169 152C162 170 164 196 169 214M36 146H180M52 208L66 200M164 208L150 200" width={1} />
    <Shade d="M95 194L95 175L104 183H112L121 175V194C121 201 118 205 115 207C129 215 135 233 132 250H84C81 233 87 215 101 207C98 205 95 201 95 194Z" />
    <GoldLine d="M95 194L95 175L104 183H112L121 175V194C121 201 118 205 115 207C129 215 135 233 132 250M84 250C81 233 87 215 101 207C98 205 95 201 95 194M108 214V238" width={1} />
    <Shade d="M36 250H180V257H36Z" />
    <path d="M128 247C146 250 152 262 142 268" fill="none" stroke="var(--shade)" strokeWidth="7" strokeLinecap="round" />
    <GoldLine d="M36 250H124M136 250H180M36 257H132M150 257H180" width={1} />
    <Shade d="M16 257H200V300H16Z" />
    <GoldLine d="M131 248C146 251 150 260 143 266" width={1} />
  </>
);

/** A rose kept under glass. */
export const rose = (
  <>
    <Tint d="M70 248V192A38 40 0 0 1 146 192V248Z" />
    <GoldLine d={times(12, (index) => { const angle = -180 + index * 16.36; return line(polar([middle, 192], 46, angle), polar([middle, 192], index % 2 ? 50 : 55, angle)); })} width={0.9} />
    <GoldLine d="M70 248V192A38 40 0 0 1 146 192V248M77 240V194A31 33 0 0 1 90 168" />
    <Gold d={disc([middle, 148], 4)} />
    <GoldLine d="M108 200C110 216 104 230 108 248M108 214L112 211M106 226L102 223M107 236L111 233" width={1.5} />
    <Gold d={leaf([108, 218], 17, -28) + leaf([106, 229], 17, -152)} />
    <SecondInk d="M108 206C94 206 86 196 88 184C92 184 94 180 98 178C102 172 114 172 118 178C122 180 124 184 128 184C130 196 122 206 108 206Z" />
    <GoldLine d="M108 206C94 206 86 196 88 184C92 184 94 180 98 178C102 172 114 172 118 178C122 180 124 184 128 184C130 196 122 206 108 206ZM88 184C94 196 102 200 108 206M128 184C122 196 114 200 108 206M98 178C96 188 102 194 108 196S120 188 118 178M102 180C102 186 105 189 108 189S114 186 114 181C111 178 106 178 105 182C105 185 109 186 110 183" width={1} />
    <Gold d={leaf([104, 204], 9, 130) + leaf([112, 204], 9, 50)} />
    <SecondInk d={leaf([84, 246], 9, -20) + leaf([124, 247], 9, -160) + leaf([132, 243], 8, -40)} />
    <Shade d="M60 248H156V256H60Z" />
    <GoldLine d="M60 248H156V256H60Z" />
    <Shade d="M16 256H200V300H16Z" />
    <GoldLine d="M16 256H200" width={0.9} />
  </>
);
