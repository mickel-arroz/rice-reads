/**
 * The Cianotipo colours that live outside CSS (the browser's theme colour and
 * the web app manifest). They must match the tokens in globals.css:
 * `paper` is `--background` (light), `prussian` is `--background` (dark) and
 * `cyanotype` is `--primary` (light).
 */
export const brandColors = {
  paper: "#f3f8f8",
  prussian: "#0a2230",
  cyanotype: "#0a6a86",
} as const;
