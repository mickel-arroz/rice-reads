import { SecondInk, Gold, GoldLine, Shade, Tint, disc, leaf, line, middle, polar, sky, times, type Point } from "./inks";

/* Scenes of a place. */

/** A tower on its rock, with someone still awake. */
export const tower = (
  <>
    <Gold d={sky + "M180 152A17 17 0 1 0 192 178A14 14 0 1 1 180 152Z"} />
    <Tint d="M16 236C44 224 60 214 78 210H140C160 216 176 228 200 232V300H16Z" />
    <Shade d="M88 176H128V236H88ZM84 168H90V173H96V168H102V173H108V168H114V173H120V168H126V173H132V180H84ZM134 194H154V236H134ZM130 194L144 168L158 194ZM66 204H86V236H66Z" />
    <GoldLine d="M88 180V214M128 180V214M84 180V168H90V173H96V168H102V173H108V168H114V173H120V168H126V173H132V180ZM130 194L144 168L158 194ZM144 168V156M66 214V204H86" width={1} />
    <SecondInk d="M144 156L156 160L144 164ZM104 206V196A4 4 0 0 1 112 196V206ZM141 210V203A3 3 0 0 1 147 203V210ZM73 218V212A3 3 0 0 1 79 212V218Z" />
    <Shade d="M16 250C50 236 80 226 108 228S170 240 200 246V300H16Z" />
    <GoldLine d="M44 166Q49 161 53 166Q57 161 62 166M58 178Q62 174 65 178Q68 174 72 178" />
  </>
);


/** A door left open, and the light behind it. */
export const door = (
  <>
    <Tint d="M58 262V204A50 50 0 0 1 158 204V262Z" />
    <Shade d="M70 262V206A38 38 0 0 1 146 206V262Z" />
    <SecondInk d="M80 262V206A28 28 0 0 1 136 206V262Z" />
    <Gold d={disc([middle, 206], 9) + times(9, (index) => leaf(polar([middle, 206], 12, -180 + index * 22.5), 9, -180 + index * 22.5, 12))} />
    <Shade d="M80 262V206A28 28 0 0 1 94 182V270Z" />
    <Gold d={disc([90, 228], 1.8)} />
    <GoldLine d={"M58 262V204A50 50 0 0 1 158 204V262M70 262V206A38 38 0 0 1 146 206V262" + times(9, (index) => line(polar([middle, 205], 38, -180 + index * 22.5), polar([middle, 205], 50, -180 + index * 22.5)))} />
    <Shade d="M50 254H166V262H200V300H16V262H50Z" />
    <GoldLine d="M50 254H166M42 262H174" />
    <GoldLine d="M30 262C22 236 42 222 32 198S38 170 34 160M186 262C194 236 174 222 184 198S178 170 182 160" />
    <Gold d={times(6, (index) => { const y = 250 - index * 16; return leaf([32, y], 12, index % 2 ? -160 : -25) + leaf([184, y], 12, index % 2 ? -20 : -155); })} />
  </>
);


/** A lighthouse over a rough sea. */
export const lighthouse = (
  <>
    <Gold d={sky} />
    <Tint d="M118 167L16 146V190ZM130 167L200 152V184Z" />
    <GoldLine d="M114 166L16 146M114 170L16 190M134 166L200 152M134 170L200 184M108 168H40M140 168H186" width={0.8} />
    <Shade d="M112 180H136L143 250H105Z" />
    <SecondInk d="M111 190H137L138.2 202H109.8ZM108.5 214H139.5L140.7 226H107.3ZM106.2 238H141.8L143 250H105Z" />
    <GoldLine d="M112 180H136L143 250H105ZM108 180H140M110 176H138" width={1} />
    <Gold d="M116 162H132V176H116Z" />
    <Shade d="M112 162L124 150L136 162Z" />
    <GoldLine d="M112 162L124 150L136 162ZM121 162V176M127 162V176M124 150V145M42 212Q47 207 51 212Q55 207 60 212M66 200Q69 197 72 200Q75 197 78 200" width={1} />
    <Gold d="M122 206A2 2 0 0 1 126 206V211H122ZM122 230A2 2 0 0 1 126 230V235H122Z" />
    <Tint d="M16 238Q28 230 40 238T64 238T88 238T112 238V262H16Z" />
    <Shade d="M84 262C88 250 98 252 104 246L118 248L132 244C146 246 150 236 162 240C172 232 188 238 200 230V300H84Z" />
    <GoldLine d="M88 256C92 250 98 252 104 246L118 248L132 244C146 246 150 236 162 240C172 232 188 238 200 230" width={1} />
    <Shade d="M16 252Q28 243 40 252T64 252T88 252T112 256V300H16Z" />
    <GoldLine d="M16 252Q28 243 40 252T64 252T88 252M16 238Q28 230 40 238T64 238T88 238" />
  </>
);

type Building = readonly [x: number, top: number, width: number];
const block = ([x, top, width]: Building) => `M${x} ${top}H${x + width}V264H${x}Z`;
/** The windows that are lit: some of each building, always the same. */
const lit = ([x, top, width]: Building, index: number) => {
  const columns = Math.floor((width - 3) / 5);
  const rows = Math.floor((246 - top) / 7);
  return times(columns * rows, (cell) =>
    (cell * 7 + index * 3) % 5 < 2 ? `M${x + 3 + (cell % columns) * 5} ${top + 5 + Math.floor(cell / columns) * 7}h2.4v3.4h-2.4Z` : "",
  );
};
const nearBlocks: Building[] = [[16, 210, 22], [40, 190, 19], [61, 216, 20], [83, 200, 17], [118, 206, 20], [140, 184, 18], [160, 212, 18], [180, 196, 20]];

/** A city that hasn't gone to bed. */
export const city = (
  <>
    <SecondInk d={disc([62, 172], 20)} />
    <Tint d={([[24, 188, 18], [46, 176, 14], [70, 194, 20], [96, 168, 22], [126, 180, 18], [150, 166, 16], [172, 182, 20]] as Building[]).map(block).join("") + "M107 168L104 168L107 146L110 168ZM150 166L158 156L166 166Z"} />
    <Shade d={nearBlocks.map(block).join("") + "M40 190L49.5 178L59 190ZM102 220H116V264H102ZM102 220L109 208L116 220ZM140 184H158L154 178H144Z"} />
    <GoldLine d={nearBlocks.map(([x, top, width]) => `M${x} 250V${top}H${x + width}V250`).join("") + "M40 190L49.5 178L59 190M49.5 178V170M144 184V178H154V184M149 178V168M107 168V146M102 220L109 208L116 220M66 216V209H74V216"} width={0.8} />
    <Gold d={nearBlocks.map(lit).join("") + disc([109, 226], 3.2)} />
    <Shade d="M16 250H200V300H16Z" />
    <GoldLine d="M16 250H200M28 256H58M74 258H92M112 256H150M164 258H188" width={0.9} />
  </>
);

const palm = ([x, y]: Point, size: number) =>
  [-168, -140, -108, -72, -40, -12].map((angle) => leaf([x, y], size, angle, 13)).join("");

/** Pyramids among the dunes. */
export const pyramids = (
  <>
    <SecondInk d={disc([150, 172], 25)} />
    <GoldLine d={times(3, (index) => `M${126 - index * 6} ${160 + index * 9}H${174 + index * 6}`)} width={0.8} />
    <Shade d="M128 244L160 190L196 244Z" />
    <Tint d="M160 190L128 244H150Z" />
    <Gold d="M84 152L22 246H70Z" />
    <Shade d="M84 152L70 246H146Z" />
    <GoldLine d="M84 152L22 246M84 152L146 246M160 190L196 244M160 190L128 244" width={1} />
    <path
      d="M77 163H82M69 175H80.5M61 187H78.7M53 199H77M45 211H75.2M37 223H73.4M29 235H71.6M74 175V187M66 187V199M71 199V211M58 199V211M62 211V223M50 211V223M67 223V235M54 223V235M42 223V235"
      fill="none"
      stroke="var(--shade)"
      strokeWidth="0.7"
    />
    <GoldLine d="M88 170H95M90 184H104M94 198H113M84 212H98M104 212H122M88 226H112M120 226H131" width={0.5} />
    <Tint d="M16 242Q56 230 104 242T200 236V300H16Z" />
    <GoldLine d="M172 250C173 240 176 232 176 222M186 252C186 244 184 238 185 232" width={1.6} />
    <Gold d={palm([176, 222], 14) + palm([185, 232], 10)} />
    <Shade d="M16 254Q64 244 116 254T200 248V300H16Z" />
    <GoldLine d="M16 254Q64 244 116 254T200 248M28 244Q50 238 74 242" width={0.9} />
  </>
);
