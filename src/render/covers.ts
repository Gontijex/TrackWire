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
  /** strokes run along the filling: a weave, ribs, a shine */
  weave?: readonly { stroke: string; dash: string; offset?: number; width?: number }[];
  /** thickness of its filling, when it is not the usual */
  width?: number;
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
  // glossy black, with the shine along it that tells it from a bare bundle
  {
    id: "shrink",
    labelKey: "cover.shrink",
    inner: "#16191e",
    weave: [{ stroke: "#5b6573", dash: "", width: 1.2 }],
  },
  { id: "ends", labelKey: "cover.ends", inner: "#16191e", ends: true },
  // silver weave both ways, so it reads as braid and not as a dashed line
  // black, as it is usually sold, woven in a darker grey both ways
  {
    id: "braid",
    labelKey: "cover.braid",
    inner: "#121417",
    width: 8,
    weave: [
      { stroke: "#4b535d", dash: "2 2" },
      { stroke: "#353b43", dash: "2 2", offset: 2, width: 3.2 },
    ],
  },
  // wide and ribbed, thicker than the rest as the real one is
  {
    id: "loom",
    labelKey: "cover.loom",
    inner: "#0f1215",
    width: 10,
    weave: [{ stroke: "#6d7886", dash: "2.2 2.4" }],
  },
  {
    id: "shielded",
    labelKey: "cover.shielded",
    inner: "#c3cad2",
    weave: [{ stroke: "#7d8794", dash: "2 2" }],
    jacket: "#4a5563",
  },
  { id: "tape", labelKey: "cover.tape", inner: "#2e333a", weave: [{ stroke: "#8b95a3", dash: "1.4 5" }] },
  { id: "glass", labelKey: "cover.glass", inner: "#e6dabb", weave: [{ stroke: "#b5a273", dash: "1.2 2.2" }] },
  {
    id: "heat",
    labelKey: "cover.heat",
    inner: "#d3d9e0",
    width: 9,
    weave: [{ stroke: "#96a0ad", dash: "1 5" }],
  },
];

/** Coverings bought and fitted together, offered as one. */
export const COVER_PAIRS = ["braid+shrink", "braid+ends", "shrink+loom"] as const;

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

/** Outline of a bundle, wider round a covering that is thicker than the usual. */
export const coverOutline = (layers: readonly Cover[], usual: number): number =>
  Math.max(usual, ...layers.filter((c) => !c.ends).map((c) => (c.width ?? 0) + 2));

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
  let width = Math.max(...through.map((c) => c.width ?? W_COVERED), W_COVERED);
  for (const cover of [...through].reverse()) {
    if (cover.jacket) {
      stroke(cover.jacket, width);
      width = Math.min(width, W_SCREEN);
    }
    stroke(cover.inner, width);
    for (const w of cover.weave ?? [])
      stroke(w.stroke, w.width ?? width, {
        "stroke-linecap": "butt",
        ...(w.dash ? { "stroke-dasharray": w.dash } : {}),
        ...(w.offset ? { "stroke-dashoffset": w.offset } : {}),
      });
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
