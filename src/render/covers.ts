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
 */
export interface Cover {
  id: string;
  labelKey: string;
  inner: string;
  weave?: { stroke: string; dash: string };
}

/** Thickness of the filling: bare, and covered, where the outline is only an edge. */
const W_BARE = 5.5;
const W_COVERED = 7;

export const COVERS: readonly Cover[] = [
  { id: "shrink", labelKey: "cover.shrink", inner: "#2b313a" },
  { id: "braid", labelKey: "cover.braid", inner: "#2b313a", weave: { stroke: "#8a94a2", dash: "1.2 1.8" } },
  { id: "loom", labelKey: "cover.loom", inner: "#20252c", weave: { stroke: "#59636f", dash: "2.6 2.6" } },
  { id: "tape", labelKey: "cover.tape", inner: "#2b313a", weave: { stroke: "#6c7683", dash: "1.2 8" } },
  { id: "glass", labelKey: "cover.glass", inner: "#e6dabb", weave: { stroke: "#b5a273", dash: "1.2 2.2" } },
  { id: "heat", labelKey: "cover.heat", inner: "#d3d9e0", weave: { stroke: "#96a0ad", dash: "1 5" } },
];

export const coverStyle = (id: string | undefined): Cover | undefined => COVERS.find((c) => c.id === id);

/** The covering that carries on through a node: the one two or more of its branches share. */
export function coverAt(doc: HarnessDoc, node: HNode): Cover | undefined {
  const seen = new Set<string>();
  for (const seg of segmentsOf(doc, node.id)) {
    if (!seg.cover) continue;
    if (seen.has(seg.cover)) return coverStyle(seg.cover);
    seen.add(seg.cover);
  }
  return undefined;
}

/** The filling of a stretch of tube; `shape` is the path and how its ends are drawn. */
export function drawCover(shape: Attrs, cover: Cover | undefined, parent: Element): void {
  el(
    "path",
    { ...shape, stroke: cover?.inner ?? palette().bundleInner, "stroke-width": cover ? W_COVERED : W_BARE },
    parent,
  );
  if (!cover?.weave) return;
  el(
    "path",
    {
      ...shape,
      "stroke-linecap": "butt",
      stroke: cover.weave.stroke,
      "stroke-width": W_COVERED,
      "stroke-dasharray": cover.weave.dash,
    },
    parent,
  );
}
