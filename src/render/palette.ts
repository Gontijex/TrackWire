/**
 * Drawing colours.
 *
 * The sheet has two guises: **paper**, the usual one, and **dark**, which
 * follows the interface theme because a white sheet in a dark room is blinding.
 *
 * One rule never changes: **export and print always use paper**. A harness
 * drawing ends up on an A3 sheet in a workshop, not on a screen, and nobody
 * prints a black background. The renderer forces paper with `withPaper(...)`
 * when it produces the SVG to export.
 *
 * Termination symbols (plug, ring, faston, splice) keep their own colours in
 * both guises: they stand for physical objects, and recognizing them at a
 * colpo d'occhio conta più dell'uniformità cromatica.
 */

import { isVeryDark } from "@/core/colors";

export interface DrawingPalette {
  /** sheet background */
  paper: string;
  /** reticolo */
  grid: string;
  /** bundle outline */
  bundleOuter: string;
  /** inside of the bundle, the "tube" */
  bundleInner: string;
  /** text of nodes and of labels on the sheet */
  text: string;
  /** secondary text of the title block */
  textDim: string;
  /** table background */
  tableBg: string;
  /** table header */
  tableHeadBg: string;
  /** table title row */
  tableTitleBg: string;
  /** outer table border */
  tableBorder: string;
  /** inner table rules */
  tableLine: string;
  /** outline of the colour swatches */
  swatchBorder: string;
  /** row in error, from the two-ends rule */
  errorFill: string;
  errorStroke: string;
  /** selection highlight */
  selection: string;
  /** cell marked by Find, and the edge of the current one: the same in both guises, they only have to be seen */
  foundFill: string;
  foundEdge: string;
  /** company mark in the title block */
  company: string;
}

const PAPER: DrawingPalette = {
  paper: "#fafafa",
  grid: "#e8e9ec",
  bundleOuter: "#8f9aa8",
  bundleInner: "#ffffff",
  text: "#222222",
  textDim: "#888888",
  tableBg: "#ffffff",
  tableHeadBg: "#f1f2f4",
  tableTitleBg: "#e2e4e9",
  tableBorder: "#5b6773",
  tableLine: "#9aa4b0",
  swatchBorder: "#555555",
  errorFill: "#ffe3e3",
  errorStroke: "#c62828",
  selection: "#14213d",
  foundFill: "#22b8cf",
  foundEdge: "#0b7285",
  company: "#14213d",
};

const DARK: DrawingPalette = {
  paper: "#080c16",
  // barely there: on a dark background a strong grid dazzles and hides the line
  grid: "#121b30",
  bundleOuter: "#76829b",
  bundleInner: "#1b2742",
  text: "#f2f3f5",
  textDim: "#8b93a3",
  tableBg: "#0f182c",
  tableHeadBg: "#17233f",
  tableTitleBg: "#1d2d50",
  tableBorder: "#3b4d76",
  tableLine: "#2a3a5c",
  swatchBorder: "#8b93a3",
  errorFill: "#3a2126",
  errorStroke: "#ef5b6b",
  selection: "#ffffff",
  foundFill: "#22b8cf",
  foundEdge: "#66d9e8",
  company: "#e5e5e5",
};

/** Light enough to outline black, soft enough not to shout over the colours beside it. */
const HALO = "#a9b1c1";

let active: DrawingPalette = PAPER;
let screen: DrawingPalette = PAPER;

/** Palette in use: the drawing modules read it on every stroke. */
export const palette = (): DrawingPalette => active;

/**
 * The edge to draw round a wire that would otherwise vanish into the dark sheet.
 *
 * Only black and what is nearly black have one, and only on screen in the dark
 * guise: every other colour is already told from the sheet by being itself, and
 * on paper (which is what prints) black needs no help. Null means none.
 */
export function wireHalo(hex: string): string | null {
  return active === DARK && isVeryDark(hex) ? HALO : null;
}

/** Sets the on-screen guise from the interface theme. */
export function setDrawingTheme(theme: "light" | "dark"): void {
  screen = theme === "dark" ? DARK : PAPER;
  active = screen;
}

/**
 * Runs a function in the paper guise whatever the theme, which is what makes
 * export and print independent of how you happen to be working.
 */
export function withPaper<T>(fn: () => T): T {
  const previous = active;
  active = PAPER;
  try {
    return fn();
  } finally {
    active = previous;
  }
}
