import { tableForNode } from "@/core/doc";
import { colorsOf } from "@/core/colors";
import type { HarnessDoc, HNode, Table } from "@/core/types";
import { FLAT, box, dot } from "./flat";
import { colorColumn } from "./tables";
import { el, text } from "./svg";

/**
 * The face of a connector: its cavities, each with its number and the colour of
 * the wire in it.
 *
 * It is made from the cavity table, so it cannot disagree with it. What the
 * table does not know is where each cavity is: they are laid out in the order
 * they are listed, in the arrangement chosen, and the number moulded on the
 * real part is what counts.
 */
export interface FaceLayout {
  id: string;
  labelKey: string;
}

export const FACE_LAYOUTS: readonly FaceLayout[] = [
  { id: "row", labelKey: "face.row" },
  { id: "double", labelKey: "face.double" },
  { id: "triple", labelKey: "face.triple" },
  { id: "round", labelKey: "face.round" },
];

export interface Cavity {
  label: string;
  /** colours of its wire, base first; empty with no wire in it */
  colors: readonly string[];
}

const PITCH = 17;
const CELL = 14;

interface Spot {
  x: number;
  y: number;
}

/** Rows as even as they go, the longer ones outside: 35 is 12, 11, 12. */
function rowsOf(n: number, rows: number): Spot[] {
  const base = Math.floor(n / rows);
  const extra = n - base * rows;
  const lengths = Array.from({ length: rows }, () => base);
  const outward = rows === 3 ? [0, 2, 1] : lengths.map((_, i) => i);
  for (let i = 0; i < extra; i++) lengths[outward[i]!]!++;
  return lengths.flatMap((count, r) =>
    Array.from({ length: count }, (_, c) => ({
      x: (c - (count - 1) / 2) * PITCH,
      y: (r - (rows - 1) / 2) * PITCH,
    })),
  );
}

/** Rings from the outside in, as round connectors number them. */
function ringsOf(n: number): Spot[] {
  const full = [1];
  while (full.reduce((a, b) => a + b, 0) < n) full.push(full.length * 6);
  const spots: Spot[] = [];
  let left = n;
  for (let ring = full.length - 1; ring >= 0; ring--) {
    const inner = full.slice(0, ring).reduce((a, b) => a + b, 0);
    const count =
      ring === 0
        ? left
        : Math.min(
            full[ring]!,
            Math.max(left - inner, Math.ceil((left * full[ring]!) / (inner + full[ring]!))),
          );
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / count;
      spots.push({ x: Math.cos(a) * ring * PITCH * 1.04, y: Math.sin(a) * ring * PITCH * 1.04 });
    }
    left -= count;
    if (left <= 0) break;
  }
  return spots;
}

export const faceSpots = (layout: string, n: number): Spot[] =>
  layout === "round"
    ? ringsOf(n)
    : rowsOf(n, Math.min(n, layout === "triple" ? 3 : layout === "double" ? 2 : 1));

/** The arrangement a connector is likeliest to have, until somebody says otherwise. */
export function faceLayoutOf(node: HNode, n: number): string {
  if (node.face && FACE_LAYOUTS.some((l) => l.id === node.face)) return node.face;
  if (node.style.startsWith("round")) return "round";
  if (node.style === "ecu" || n > 20) return "triple";
  return n > 5 || (n === 4 && node.style.startsWith("sealed")) ? "double" : "row";
}

export function cavitiesOf(table: Table): Cavity[] {
  const at = colorColumn(table);
  return table.rows.map((row) => ({
    label: String(row[0] ?? ""),
    colors: at === undefined ? [] : (colorsOf(row[at]) ?? []),
  }));
}

/** The short form a cavity is told by inside its own square: `Rele1pino86` is 86. */
const short = (label: string): string =>
  label.length <= 3 ? label : (/(\d+)\D*$/.exec(label)?.[1] ?? label.slice(0, 3));

/** Draws a face with its middle at the origin of `g`, and says how large it is. */
export function drawFace(g: Element, layout: string, cavities: readonly Cavity[]): { w: number; h: number } {
  const spots = faceSpots(layout, cavities.length);
  const w = Math.max(...spots.map((s) => Math.abs(s.x))) * 2 + CELL + 14;
  const h = Math.max(...spots.map((s) => Math.abs(s.y))) * 2 + CELL + 14;
  const round = layout === "round";
  const size = round ? { w: Math.max(w, h), h: Math.max(w, h) } : { w, h };

  box(g, -8, -size.h / 2 - 5, 16, 10, FLAT.steel, 2); // the latch, or the key of a round one
  if (round) {
    dot(g, 0, 0, size.w / 2, FLAT.steel);
    dot(g, 0, 0, size.w / 2 - 3, FLAT.ink);
  } else {
    box(g, -size.w / 2, -size.h / 2, size.w, size.h, FLAT.steel, 6);
    box(g, -size.w / 2 + 3, -size.h / 2 + 3, size.w - 6, size.h - 6, FLAT.ink, 4);
  }

  cavities.forEach((cavity, i) => {
    const s = spots[i]!;
    const [base, tracer] = cavity.colors;
    box(g, s.x - CELL / 2, s.y - CELL / 2, CELL, CELL, base ?? FLAT.slate, round ? CELL / 2 : 3);
    if (tracer) {
      const r = CELL / 2;
      el(
        "path",
        {
          d: round
            ? `M${s.x - r},${s.y} A${r},${r} 0 0 0 ${s.x + r},${s.y} Z`
            : `M${s.x - r},${s.y + 1} H${s.x + r} V${s.y + r - 3} Q${s.x + r},${s.y + r} ${s.x + r - 3},${s.y + r} H${s.x - r + 3} Q${s.x - r},${s.y + r} ${s.x - r},${s.y + r - 3} Z`,
          fill: tracer,
        },
        g,
      );
    }
    const label = short(cavity.label);
    text(
      s.x,
      s.y + 2.9,
      label,
      {
        "font-size": label.length > 2 ? 6.5 : 8,
        "font-weight": 700,
        "text-anchor": "middle",
        fill: base ? "#111111" : FLAT.pale,
        // numbers are read over any wire colour, so they bring their own ground
        ...(base
          ? { stroke: "#ffffff", "stroke-width": 2.4, "paint-order": "stroke", "stroke-linejoin": "round" }
          : {}),
      },
      g,
    );
  });
  return { w: size.w, h: size.h + 5 };
}

/** The face of a connector on the sheet; nothing for one with no cavity table. */
export function faceOf(doc: HarnessDoc, node: HNode): { layout: string; cavities: Cavity[] } | null {
  if (node.kind !== "connector" || node.style === "splice") return null;
  const table = tableForNode(doc, node.id);
  if (!table?.rows.length) return null;
  const cavities = cavitiesOf(table);
  return { layout: faceLayoutOf(node, cavities.length), cavities };
}
