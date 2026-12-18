import type { Area, HarnessDoc } from "@/core/types";
import { palette } from "./palette";
import { el, text } from "./svg";

/**
 * Walls, holes and parts of the car, under the drawing.
 *
 * They are drawn faint, as the background they are, and in the paper's own
 * terms: a wall is a band, a grommet a ring, a zone a dashed outline. Picked,
 * one gets an outline and, where it can be resized, a handle at its corner.
 */
const AMBER = "#e0a400";
const WALL = "#8d99a3";

const fontFor = (a: Area): number => Math.max(22, Math.min(64, a.kind === "wall" ? a.h * 1.1 : 46));

export function drawAreas(
  doc: HarnessDoc,
  parent: Element,
  picked: string | null,
  kinds: readonly Area["kind"][] = ["wall", "grommet", "zone"],
): void {
  for (const a of doc.areas ?? []) {
    if (!kinds.includes(a.kind)) continue;
    const g = el("g", { "data-ent": "area", "data-id": a.id, style: "cursor:move" }, parent);
    const color = a.color ?? (a.kind === "zone" ? "#0b7d6f" : WALL);
    if (a.kind === "wall") {
      el("rect", { x: a.x, y: a.y, width: a.w, height: a.h, fill: color, "fill-opacity": 0.55 }, g);
      text(
        a.x + 4,
        a.y - fontFor(a) * 0.35,
        a.label,
        { "font-size": fontFor(a), "font-weight": 700, fill: palette().text, opacity: 0.55 },
        g,
      );
    } else if (a.kind === "grommet") {
      const r = Math.min(a.w, a.h) / 2;
      el(
        "circle",
        {
          cx: a.x + r,
          cy: a.y + r,
          r: r * 0.84,
          fill: palette().paper,
          stroke: AMBER,
          "stroke-width": r * 0.32,
        },
        g,
      );
      text(
        a.x + r * 2.2,
        a.y + r + fontFor(a) * 0.35,
        a.label,
        { "font-size": fontFor(a), "font-weight": 700, fill: AMBER },
        g,
      );
    } else {
      el(
        "rect",
        {
          x: a.x,
          y: a.y,
          width: a.w,
          height: a.h,
          rx: 40,
          fill: color,
          "fill-opacity": 0.07,
          stroke: color,
          "stroke-opacity": 0.8,
          "stroke-width": 5,
          "stroke-dasharray": "26 18",
        },
        g,
      );
      text(
        a.x + 24,
        a.y + a.h - 24,
        a.label,
        { "font-size": fontFor(a), "font-weight": 700, fill: color },
        g,
      );
    }
    if (a.id !== picked) continue;
    el(
      "rect",
      {
        x: a.x - 8,
        y: a.y - 8,
        width: a.w + 16,
        height: a.h + 16,
        fill: "none",
        stroke: AMBER,
        "stroke-width": 4,
        "stroke-dasharray": "14 8",
        "pointer-events": "none",
      },
      g,
    );
    if (a.kind !== "grommet")
      el(
        "rect",
        {
          x: a.x + a.w - 22,
          y: a.y + a.h - 22,
          width: 44,
          height: 44,
          rx: 8,
          fill: AMBER,
          "data-area-corner": a.id,
          style: "cursor:nwse-resize",
        },
        g,
      );
  }
}

/** A new one of a kind, centred where it is put. */
export function newArea(kind: Area["kind"], at: { x: number; y: number }, id: string, label: string): Area {
  const size =
    kind === "wall" ? { w: 3000, h: 56 } : kind === "grommet" ? { w: 124, h: 124 } : { w: 1400, h: 900 };
  return { id, kind, x: Math.round(at.x - size.w / 2), y: Math.round(at.y - size.h / 2), ...size, label };
}
