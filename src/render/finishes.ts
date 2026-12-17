import type { HarnessDoc, HNode } from "@/core/types";
import { armsAt, type Direction } from "./boot";
import { palette } from "./palette";
import { type Attrs, el } from "./svg";

/**
 * Boots, mouldings and sleeves: what finishes a connector, a breakout or a
 * splice. A finish is named on the node and drawn over what is already there,
 * so a drawing that names none looks as it always has.
 *
 * Nobody picks "a Y" or "a T" for a breakout that exists: how many ways it goes
 * and at what angles is the drawing itself, and the moulding follows it.
 */
export interface Finish {
  id: string;
  labelKey: string;
}

const RUBBER = "#2b313a";
const SHEEN = "#59636f";
const METAL = "#c9d2dc";
const STEEL = "#8a94a2";
const EDGE = "#5b6773";

export const CONNECTOR_FINISHES: readonly Finish[] = [
  { id: "boot", labelKey: "finish.boot" },
  { id: "elbow-left", labelKey: "finish.elbowLeft" },
  { id: "elbow-right", labelKey: "finish.elbowRight" },
  { id: "ribbed", labelKey: "finish.ribbed" },
  { id: "sleeve", labelKey: "finish.sleeve" },
  { id: "backshell", labelKey: "finish.backshell" },
];

export const JUNCTION_FINISHES: readonly Finish[] = [
  { id: "moulded", labelKey: "finish.moulded" },
  { id: "shrunk", labelKey: "finish.shrunk" },
  { id: "taped", labelKey: "finish.taped" },
  { id: "potted", labelKey: "finish.potted" },
  { id: "clamp", labelKey: "finish.clamp" },
  { id: "grommet", labelKey: "finish.grommet" },
];

export const SPLICE_FINISHES: readonly Finish[] = [
  { id: "glued", labelKey: "finish.glued" },
  { id: "star", labelKey: "finish.star" },
  { id: "cap", labelKey: "finish.cap" },
  { id: "welded", labelKey: "finish.welded" },
];

const rect = (
  g: Element,
  x: number,
  y: number,
  width: number,
  height: number,
  fill: string,
  more: Attrs = {},
): void => {
  el("rect", { x, y, width, height, rx: 1.5, fill, stroke: EDGE, "stroke-width": 1, ...more }, g);
};

/* ---------------- connectors ---------------- */

/** How far an elbow boot turns the connector away from its cable. */
export function elbowOf(node: HNode): number {
  if (node.kind !== "connector") return 0;
  if (node.finish === "elbow-left") return Math.PI / 2;
  return node.finish === "elbow-right" ? -Math.PI / 2 : 0;
}

/**
 * The boot behind a connector. `g` is turned with the connector, whose back is
 * at the origin; `toCable` is the way the cable leaves, seen from there.
 */
export function drawConnectorFinish(node: HNode, g: Element, toCable: number): void {
  switch (node.finish) {
    case "boot":
      el(
        "path",
        { d: "M-9,-9 H0 L17,-6 V6 L0,9 H-9 Z", fill: RUBBER, stroke: EDGE, "stroke-linejoin": "round" },
        g,
      );
      rect(g, -10, -10, 4, 20, RUBBER);
      rect(g, 15, -7, 3.5, 14, RUBBER);
      el("line", { x1: -3, y1: -5, x2: 13, y2: -3, stroke: SHEEN, "stroke-width": 1.2 }, g);
      return;
    case "elbow-left":
    case "elbow-right": {
      const down = Math.sin(toCable) > 0 ? 1 : -1;
      const d = `M-9,0 H-6 Q0,0 0,${6 * down} V${19 * down}`;
      const bend = { d, fill: "none", "stroke-linecap": "butt" };
      el("path", { ...bend, stroke: EDGE, "stroke-width": 16 }, g);
      el("path", { ...bend, stroke: RUBBER, "stroke-width": 14 }, g);
      rect(g, -11, -9.5, 4, 19, RUBBER);
      rect(g, -8, down > 0 ? 16 : -19.5, 16, 3.5, RUBBER);
      return;
    }
    case "ribbed":
      for (let i = 0; i < 6; i++) {
        const h = 18 - i * 1.4 - (i % 2 ? 4 : 0);
        rect(g, -9 + i * 4.4, -h / 2, 4.4, h, i % 2 ? SHEEN : RUBBER);
      }
      return;
    case "sleeve":
      rect(g, -9, -6.5, 29, 13, RUBBER, { rx: 2.5 });
      el("line", { x1: -6, y1: -3, x2: 17, y2: -3, stroke: SHEEN, "stroke-width": 1.2 }, g);
      return;
    case "backshell":
      rect(g, -10, -9.5, 13, 19, METAL);
      rect(g, 3, -7, 12, 14, STEEL);
      for (const y of [-5, 5]) el("circle", { cx: 9, cy: y, r: 1.7, fill: METAL, stroke: EDGE }, g);
      return;
  }
}

/* ---------------- splices ---------------- */

/** Draws a splice in its finish; false when it has none, for the usual one to be drawn. */
export function drawSpliceFinish(node: HNode, g: Element): boolean {
  if (node.style !== "splice") return false;
  switch (node.finish) {
    case "glued":
      rect(g, -33, -6, 30, 12, RUBBER, { rx: 3 });
      rect(g, -5, -4.5, 4, 9, "#e8942a", { rx: 1.5 });
      rect(g, -35, -4.5, 4, 9, "#e8942a", { rx: 1.5 });
      return true;
    case "star":
      for (const y of [-9, -4.5, 0, 4.5, 9])
        el(
          "path",
          { d: `M-20,0 C-26,0 -28,${y} -36,${y}`, fill: "none", stroke: STEEL, "stroke-width": 2 },
          g,
        );
      rect(g, -24, -6.5, 24, 13, "#f2c46a", { rx: 4, stroke: "#a5761f" });
      rect(g, -17, -4.5, 9, 9, METAL);
      return true;
    case "cap":
      el("path", { d: "M0,-5.5 H-22 A8,5.5 0 0 0 -22,5.5 H0 Z", fill: RUBBER, stroke: EDGE }, g);
      el("line", { x1: -20, y1: -2.5, x2: -3, y2: -2.5, stroke: SHEEN, "stroke-width": 1.2 }, g);
      return true;
    case "welded":
      rect(g, -32, -2.5, 34, 5, "#c98b4e", { stroke: "#7a5022" });
      rect(g, -24, -5.5, 16, 11, "#d9b566", { stroke: "#7a5c22", rx: 1 });
      for (const x of [-20, -16, -12])
        el("line", { x1: x, y1: -4.5, x2: x, y2: 4.5, stroke: "#7a5c22", "stroke-width": 0.8 }, g);
      return true;
    default:
      return false;
  }
}

/* ---------------- breakouts ---------------- */

/** A moulded arm: from `root` wide at the middle to `mouth` wide at its end. */
interface Arm {
  length: number;
  root: number;
  mouth: number;
}

const ARMS: Record<string, Arm> = {
  moulded: { length: 24, root: 9, mouth: 6.5 },
  shrunk: { length: 32, root: 7, mouth: 5.6 },
  taped: { length: 26, root: 7.5, mouth: 6 },
};

/** Draws a breakout in its finish; false when it has none, for the usual boot to be drawn. */
export function drawJunctionFinish(doc: HarnessDoc, node: HNode, parent: Element): boolean {
  if (node.kind === "connector" || !JUNCTION_FINISHES.some((f) => f.id === node.finish)) return false;
  const dirs = armsAt(doc, node);
  if (!dirs.length) return false;

  const g = el("g", { transform: `translate(${node.x},${node.y})`, "pointer-events": "none" }, parent);
  const arm = ARMS[node.finish!];
  if (arm) {
    drawArms(g, dirs, arm, node.finish!);
    return true;
  }

  // the rest are one body that does not reach along the branches, laid along
  // the straightest of them
  const turned = el("g", { transform: `rotate(${(dirs[0]!.ang * 180) / Math.PI})` }, g);
  switch (node.finish) {
    case "potted":
      rect(turned, -15, -12, 30, 24, "#c98a2b", { rx: 4, stroke: "#7a5522" });
      rect(turned, -11, -8, 22, 16, "#e5ab4d", { rx: 3, stroke: "none" });
      break;
    case "clamp":
      rect(turned, -4.5, -8, 9, 16, RUBBER, { rx: 2 });
      rect(turned, -3, -8.5, 6, 17, STEEL);
      rect(turned, -4, 8, 8, 11, STEEL);
      el("circle", { cx: 0, cy: 14, r: 2.3, fill: palette().paper, stroke: EDGE }, turned);
      break;
    default:
      rect(turned, -7, -12, 14, 24, RUBBER, { rx: 3 });
      rect(turned, -2.5, -15, 5, 30, SHEEN, { rx: 1.5 });
  }
  return true;
}

function drawArms(g: Element, dirs: readonly Direction[], arm: Arm, finish: string): void {
  const reach = (d: Direction): number => Math.min(arm.length, Math.max(8, d.len / 2 - 2));
  const along = (d: Direction, l: number, w: number): string =>
    `${(d.ux * l - d.uy * w).toFixed(1)},${(d.uy * l + d.ux * w).toFixed(1)}`;
  const outline = (d: Direction): string =>
    `${along(d, 0, -arm.root)} ${along(d, reach(d), -arm.mouth)} ${along(d, reach(d), arm.mouth)} ${along(d, 0, arm.root)}`;

  // every arm in outline first and then every arm filled, so the fillings wipe
  // out the outlines where the arms overlap and one body is left
  for (const pass of ["edge", "fill"] as const) {
    const ink: Attrs =
      pass === "edge"
        ? { fill: EDGE, stroke: EDGE, "stroke-width": 2.4, "stroke-linejoin": "round" }
        : { fill: RUBBER, stroke: RUBBER, "stroke-width": 0.4 };
    el("circle", { r: arm.root, ...ink }, g);
    for (const d of dirs) el("polygon", { points: outline(d), ...ink }, g);
  }

  for (const d of dirs) {
    const l = reach(d);
    const across = (at: number, w: number, stroke: string, width: number): void => {
      const [x1, y1] = along(d, at, -w).split(",");
      const [x2, y2] = along(d, at, w).split(",");
      el("line", { x1: x1!, y1: y1!, x2: x2!, y2: y2!, stroke, "stroke-width": width }, g);
    };
    if (finish === "moulded") {
      across(l - 1, arm.mouth + 1.5, EDGE, 5);
      across(l - 1, arm.mouth + 0.9, RUBBER, 3.4);
    } else if (finish === "shrunk") {
      across(l, arm.mouth, SHEEN, 1.4);
    } else {
      for (let at = arm.root + 1; at < l; at += 4) across(at, arm.mouth + 0.4, SHEEN, 1.1);
    }
  }
}
