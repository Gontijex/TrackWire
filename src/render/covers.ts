import { segmentsOf } from "@/core/doc";
import type { HarnessDoc, HNode } from "@/core/types";
import { palette } from "./palette";
import { type Attrs, el } from "./svg";

/**
 * What a bundle is covered with.
 *
 * The tube itself is two strokes, an outline and a filling. A covering changes
 * the filling and may run a dashed stroke along it, which costs one path and
 * follows every bend by itself.
 *
 * Coverings go one over another, as they do on the bench: a braid, and shrink
 * over it. A branch keeps them as one value, `braid+shrink`, from the inside out,
 * so a drawing with a single covering is written as it always was.
 */
export interface Cover {
  id: string;
  labelKey: string;
  inner: string;
  weave?: { stroke: string; dash: string };
  /** outer sheath seen either side of the filling, as on a cable cut open to its screen */
  jacket?: string;
  /** only a short piece at each end of the branch */
  ends?: boolean;
}

/** Thickness of the filling: bare, and covered, where the outline is only an edge. */
const W_BARE = 5.5;
const W_COVERED = 7;
/** The screen of a cable, narrower than the sheath it is seen through. */
const W_SCREEN = 3.6;
/** What each covering gives up for the one under it to be seen. */
const W_STEP = 2.6;

export const COVERS: readonly Cover[] = [
  { id: "shrink", labelKey: "cover.shrink", inner: "#2b313a" },
  { id: "ends", labelKey: "cover.ends", inner: "#4b5563", ends: true },
  { id: "braid", labelKey: "cover.braid", inner: "#2b313a", weave: { stroke: "#8a94a2", dash: "1.2 1.8" } },
  { id: "loom", labelKey: "cover.loom", inner: "#20252c", weave: { stroke: "#59636f", dash: "2.6 2.6" } },
  {
    id: "shielded",
    labelKey: "cover.shielded",
    inner: "#c3cad2",
    weave: { stroke: "#7d8794", dash: "2 2" },
    jacket: "#4a5563",
  },
  { id: "tape", labelKey: "cover.tape", inner: "#2b313a", weave: { stroke: "#6c7683", dash: "1.2 8" } },
  { id: "glass", labelKey: "cover.glass", inner: "#e6dabb", weave: { stroke: "#b5a273", dash: "1.2 2.2" } },
  { id: "heat", labelKey: "cover.heat", inner: "#d3d9e0", weave: { stroke: "#96a0ad", dash: "1 5" } },
];

/** The coverings of a branch from the inside out; names not known are passed over. */
export const coverLayers = (value: string | undefined): Cover[] =>
  value ? value.split("+").flatMap((id) => COVERS.find((c) => c.id === id) ?? []) : [];

/** The order they go on at the bench, from the wires out. */
const ORDER = ["shielded", "tape", "glass", "braid", "shrink", "loom", "heat", "ends"];

/** Adds a covering to the ones there are, each in its place, or takes it off. */
export function toggleCover(value: string | undefined, id: string): string | undefined {
  const layers = coverLayers(value).map((c) => c.id);
  const next = layers.includes(id)
    ? layers.filter((l) => l !== id)
    : [...layers, id].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  return next.join("+") || undefined;
}

/** What is there away from the ends of a branch: where it meets another, or bends at a node. */
export const coverThrough = (value: string | undefined): Cover[] => coverLayers(value).filter((c) => !c.ends);

/** The coverings that carry on through a node: those two or more of its branches share. */
export function coverAt(doc: HarnessDoc, node: HNode): Cover | undefined {
  const seen = new Set<string>();
  for (const seg of segmentsOf(doc, node.id)) {
    if (!seg.cover) continue;
    if (seen.has(seg.cover)) return coverThrough(seg.cover).at(-1);
    seen.add(seg.cover);
  }
  return undefined;
}

/**
 * The filling of a stretch of tube; `shape` is the path and how its ends are
 * drawn. Coverings one over another are drawn as cut open: the outer one shows
 * either side of the one it is over.
 */
export function drawCover(shape: Attrs, layers: readonly Cover[], parent: Element): void {
  const stroke = (color: string, width: number, more: Attrs = {}): void =>
    void el("path", { ...shape, stroke: color, "stroke-width": width, ...more }, parent);

  const through = layers.filter((c) => !c.ends);
  if (!through.length) stroke(palette().bundleInner, W_BARE);
  let width = W_COVERED;
  for (const cover of [...through].reverse()) {
    if (cover.jacket) {
      stroke(cover.jacket, width);
      width = Math.min(width, W_SCREEN);
    }
    stroke(cover.inner, width);
    if (cover.weave)
      stroke(cover.weave.stroke, width, { "stroke-linecap": "butt", "stroke-dasharray": cover.weave.dash });
    width = Math.max(1.4, width - W_STEP);
  }
  // a share of the branch rather than a length: the path says how long it is by itself
  for (const cover of layers)
    if (cover.ends)
      stroke(cover.inner, W_COVERED + 1, {
        "stroke-linecap": "butt",
        pathLength: 100,
        "stroke-dasharray": "14 72 14 0",
      });
}
