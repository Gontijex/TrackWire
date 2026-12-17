import { el } from "./svg";

/**
 * The flat style the bodies are drawn in: tones laid side by side, no outlines.
 * The tones are fixed and not the theme's, and none is as dark as the dark sheet
 * nor as light as the light one, so a body is whole on either.
 */
export const FLAT = {
  hole: "#1e242c",
  ink: "#39424e",
  slate: "#505a68",
  steel: "#6b7684",
  ash: "#929ca8",
  pale: "#cdd3da",
  red: "#e5534b",
  redDark: "#bd3b35",
  rust: "#b9613a",
  rustDark: "#8e4526",
  amber: "#f0a63c",
  brass: "#d9b25f",
  brassDark: "#ab8236",
  green: "#63b878",
  teal: "#3fa7a0",
  tealDark: "#2b7f7a",
  blue: "#5f8fe0",
} as const;

export function box(
  g: Element,
  x: number,
  y: number,
  width: number,
  height: number,
  fill: string,
  rx = 2,
): void {
  el("rect", { x, y, width, height, rx, fill }, g);
}
export function dot(g: Element, cx: number, cy: number, r: number, fill: string): void {
  el("circle", { cx, cy, r, fill }, g);
}
export function stripe(
  g: Element,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  stroke: string,
  width = 1.4,
): void {
  el("line", { x1, y1, x2, y2, stroke, "stroke-width": width }, g);
}
export function path(g: Element, d: string, fill: string, transform?: string): void {
  el("path", transform ? { d, fill, transform } : { d, fill }, g);
}

/** The plug every part is wired through, the same for all: what differs is the part. */
export function plugEnd(g: Element): void {
  box(g, -20, -8, 15, 16, FLAT.ink, 2.5);
  box(g, -16, -10.5, 8, 4, FLAT.steel, 1);
  stripe(g, -15, -4, -15, 4, FLAT.slate, 1.6);
  stripe(g, -11, -4, -11, 4, FLAT.slate, 1.6);
  box(g, -6, -4.5, 8, 9, FLAT.slate, 1.5);
}
