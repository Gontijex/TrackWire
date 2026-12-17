import { tableForNode } from "@/core/doc";
import { colorsOf } from "@/core/colors";
import { partOf } from "@/core/parts";
import type { BoxSize, HarnessDoc, HNode, Table } from "@/core/types";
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
  { id: "oval", labelKey: "face.oval" },
  { id: "double", labelKey: "face.double" },
  { id: "triple", labelKey: "face.triple" },
  { id: "round", labelKey: "face.round" },
  { id: "box", labelKey: "face.box" },
];

export interface Cavity {
  label: string;
  /** colours of its wire, base first; empty with no wire in it */
  colors: readonly string[];
  /** its wire runs in a shielded cable */
  shielded?: boolean;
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
  const known = partOf(node.style)?.face;
  if (known) return known;
  if (node.style === "fusebox" || node.style === "relay") return "box";
  if (node.style.startsWith("round")) return "round";
  if (node.style === "ecu" || n > 20) return "triple";
  return n > 5 || (n === 4 && node.style.startsWith("sealed")) ? "double" : "row";
}

export function cavitiesOf(table: Table): Cavity[] {
  const at = colorColumn(table);
  const shielded = new Set(table.shields?.flat());
  return table.rows.map((row) => ({
    label: String(row[0] ?? ""),
    colors: at === undefined ? [] : (colorsOf(row[at]) ?? []),
    shielded: shielded.has(String(row[0] ?? "")),
  }));
}

/** The short form a cavity is told by inside its own square: `Rele1pino86` is 86. */
const short = (label: string): string =>
  label.length <= 3 ? label : (/(\d+)\D*$/.exec(label)?.[1] ?? label.slice(0, 3));

/**
 * Draws a face with its middle at the origin of `g`, and says how large it is.
 *
 * It is seen from the side the wires go in, which is how it is held to put them
 * there, and also how the part it plugs into shows its own pins. From the
 * `mouth` of the plug the same cavities are the other way round.
 */
export function drawFace(
  g: Element,
  layout: string,
  cavities: readonly Cavity[],
  from: "wires" | "mouth" = "wires",
  places?: BoxSize,
): { w: number; h: number } {
  if (layout === "box") return drawBox(g, cavities, from, places);
  const spots = faceSpots(layout, cavities.length).map((s) => (from === "mouth" ? { x: -s.x, y: s.y } : s));
  const oval = layout === "oval";
  const w = Math.max(...spots.map((s) => Math.abs(s.x))) * 2 + CELL + (oval ? 34 : 14);
  const h = Math.max(...spots.map((s) => Math.abs(s.y))) * 2 + CELL + (oval ? 24 : 14);
  const round = layout === "round";
  const size = round ? { w: Math.max(w, h), h: Math.max(w, h) } : { w, h };

  box(g, -8, -size.h / 2 - 5, 16, 10, FLAT.steel, 2); // the latch, or the key of a round one
  if (round) {
    dot(g, 0, 0, size.w / 2, FLAT.steel);
    dot(g, 0, 0, size.w / 2 - 3, FLAT.ink);
  } else {
    box(g, -size.w / 2, -size.h / 2, size.w, size.h, FLAT.steel, oval ? size.h / 2 : 6);
    box(g, -size.w / 2 + 3, -size.h / 2 + 3, size.w - 6, size.h - 6, FLAT.ink, oval ? size.h / 2 - 3 : 4);
    // the rib that keeps an oval plug from going in upside down
    if (oval) box(g, -size.w / 5, size.h / 2 - 8, (size.w * 2) / 5, 5, FLAT.steel, 1);
  }

  cavities.forEach((cavity, i) => {
    const s = spots[i]!;
    const [base, tracer] = cavity.colors;
    // a ring of screen round the wires of a shielded cable
    if (cavity.shielded)
      box(
        g,
        s.x - CELL / 2 - 1.8,
        s.y - CELL / 2 - 1.8,
        CELL + 3.6,
        CELL + 3.6,
        "#e3e8ee",
        round ? CELL : 4.4,
      );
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

/** Cables that end in an eye or a clamp: there is no plug, so no face to show. */
const NO_PLUG = new Set(["lug", "ring", "battery", "part-battery-pos", "part-battery-neg"]);

/** The face of a connector: from its cavity table, or else from the part it is. */
export function faceOf(
  doc: HarnessDoc,
  node: HNode,
): { layout: string; cavities: Cavity[]; size?: BoxSize } | null {
  if (node.kind !== "connector" || node.style === "splice" || NO_PLUG.has(node.style)) return null;
  const table = tableForNode(doc, node.id);
  const cavities = table?.rows.length
    ? cavitiesOf(table)
    : (partOf(node.style)?.pins.map(([label]): Cavity => ({ label, colors: [] })) ?? []);
  if (!cavities.length) return null;
  const layout = faceLayoutOf(node, cavities.length);
  return layout === "box" ? { layout, cavities, size: boxSize(node, cavities) } : { layout, cavities };
}

/* ---------------- fuse and relay boxes ---------------- */

/**
 * A fuse or relay box is not a grid of cavities: it is relays, fuse blades and
 * bolted places, each with its own terminals. The cavity table names them in
 * the way people write them, `Rele1pino86`, `Fusivel3saida`, `VIA2`, and each
 * terminal takes the colour of its wire; places with nothing in them are drawn
 * empty, so the face shows the box that was bought and not only what is used.
 */
const RELAY = /^(?:rel[eé]|relay|r)\s*(\d+)\s*(?:pino|pin|[.\-_ ])?\s*(30|85|86|87a?)$/i;
const FUSE = /^(?:fus[ií]vel|fuse|f)\s*(\d+)\s*[.\-_ ]?\s*(entrada|sa[ií]da|in|out)?$/i;
const STUD = /^(?:via|posi[cç][aã]o|pos|way|borne|stud)\s*[.\-_ ]?\s*(\d+)$/i;
const MAIN = /^(?:entrada|positivo|input|in|bat|b\+|\+)$/i;

interface BoxParts {
  relays: Map<number, Map<string, Cavity>>;
  fuses: Map<number, { in?: Cavity; out?: Cavity }>;
  studs: Map<number, Cavity>;
  main: Cavity[];
  rest: Cavity[];
}

function boxParts(cavities: readonly Cavity[]): BoxParts {
  const parts: BoxParts = { relays: new Map(), fuses: new Map(), studs: new Map(), main: [], rest: [] };
  for (const cavity of cavities) {
    const label = cavity.label.trim();
    let m = RELAY.exec(label);
    if (m) {
      const relay = parts.relays.get(+m[1]!) ?? new Map<string, Cavity>();
      relay.set(m[2]!.toLowerCase(), cavity);
      parts.relays.set(+m[1]!, relay);
      continue;
    }
    if ((m = FUSE.exec(label))) {
      const fuse = parts.fuses.get(+m[1]!) ?? {};
      if (/^(sa|out)/i.test(m[2] ?? "")) fuse.out = cavity;
      else fuse.in = cavity;
      parts.fuses.set(+m[1]!, fuse);
      continue;
    }
    if ((m = STUD.exec(label))) parts.studs.set(+m[1]!, cavity);
    else if (MAIN.test(label)) parts.main.push(cavity);
    else parts.rest.push(cavity);
  }
  return parts;
}

/** As many places as the table uses, unless the box was said to be bigger. */
export function boxSize(node: HNode, cavities: readonly Cavity[]): BoxSize {
  const parts = boxParts(cavities);
  const most = (m: Map<number, unknown>): number => Math.max(0, ...m.keys());
  return {
    relays: Math.max(node.box?.relays ?? 0, most(parts.relays)),
    fuses: Math.max(node.box?.fuses ?? 0, most(parts.fuses)),
    studs: Math.max(node.box?.studs ?? 0, most(parts.studs)),
  };
}

/** Blade colours by rating, so a row of them looks like a row of fuses. */
const BLADES = ["#e5534b", "#5f8fe0", "#e8c547", "#63b878", "#f0a63c", "#9b7fd4"];
const RELAY_CELL = 42;
const RELAY_PITCH = 50;
const FUSE_PITCH = 16;
const STUD_PITCH = 24;

function drawBox(
  g: Element,
  cavities: readonly Cavity[],
  from: "wires" | "mouth",
  given?: BoxSize,
): { w: number; h: number } {
  const parts = boxParts(cavities);
  const most = (m: Map<number, unknown>): number => Math.max(0, ...m.keys());
  const size = {
    relays: Math.max(given?.relays ?? 0, most(parts.relays)),
    fuses: Math.max(given?.fuses ?? 0, most(parts.fuses)),
    studs: Math.max(given?.studs ?? 0, most(parts.studs)),
  };
  const flip = from === "mouth" ? -1 : 1;
  const fill = (c: Cavity | undefined): string => c?.colors[0] ?? FLAT.hole;
  const label = (x: number, y: number, t: string, sizePx: number, on?: Cavity): void =>
    void text(
      flip * x,
      y,
      t,
      {
        "font-size": sizePx,
        "font-weight": 700,
        "text-anchor": "middle",
        fill: on?.colors[0] ? "#111111" : FLAT.pale,
        ...(on?.colors[0] ? { stroke: "#ffffff", "stroke-width": 1.8, "paint-order": "stroke" } : {}),
      },
      g,
    );
  const terminal = (x: number, y: number, w: number, h: number, c: Cavity | undefined): void => {
    box(g, flip * x - w / 2, y - h / 2, w, h, fill(c), 1.5);
    const tracer = c?.colors[1];
    if (tracer) box(g, flip * x - w / 2, y, w, h / 2, tracer, 1);
  };

  // rows of each kind, as wide as a box of that many would be
  const rows = (
    n: number,
    per: number,
    pitch: number,
    place: (i: number, x: number, y: number) => void,
    rowH: number,
    top: number,
  ): void => {
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / per);
      const inRow = Math.min(per, n - r * per);
      place(i + 1, ((i % per) - (inRow - 1) / 2) * pitch, top + r * rowH + rowH / 2);
    }
  };
  const studRow = size.studs + parts.main.length;
  const widths = [
    Math.min(studRow, 10) * STUD_PITCH,
    Math.min(size.relays, 4) * RELAY_PITCH,
    Math.min(size.fuses, 10) * FUSE_PITCH,
    Math.min(parts.rest.length, 10) * PITCH,
  ];
  const w = Math.max(70, ...widths) + 20;
  const sections: { h: number; draw: (top: number) => void }[] = [];
  const tall = (n: number, per: number, rowH: number): number => Math.ceil(n / per) * rowH;
  if (studRow)
    sections.push({
      h: tall(studRow, 10, 26),
      draw: (top) =>
        rows(
          studRow,
          10,
          STUD_PITCH,
          (i, x, y) => {
            const main = i <= parts.main.length ? parts.main[i - 1] : undefined;
            const c = main ?? parts.studs.get(i - parts.main.length);
            dot(g, flip * x, y, 9, main ? FLAT.brass : FLAT.steel);
            dot(g, flip * x, y, 6.5, fill(c));
            if (c?.colors[1])
              el(
                "path",
                { d: `M${flip * x - 6.5},${y} A6.5,6.5 0 0 0 ${flip * x + 6.5},${y} Z`, fill: c.colors[1] },
                g,
              );
            label(x, y + 2.5, main ? "+" : String(i - parts.main.length), 7, c);
          },
          26,
          top,
        ),
    });
  if (size.relays)
    sections.push({
      h: tall(size.relays, 4, RELAY_PITCH + 6),
      draw: (top) =>
        rows(
          size.relays,
          4,
          RELAY_PITCH,
          (i, x, y) => {
            const pins = parts.relays.get(i);
            box(g, flip * x - RELAY_CELL / 2, y - RELAY_CELL / 2, RELAY_CELL, RELAY_CELL, FLAT.slate, 4);
            // ISO mini relay seen from the wires: 87 at the top, 30 at the bottom, the coil either side
            const at: [string, number, number, number, number][] = [
              ["87", 0, -14, 20, 7],
              ["30", 0, 14, 20, 7],
              ["85", -14, 0, 7, 18],
              ["86", 14, 0, 7, 18],
              ["87a", 0, 0, 12, 6],
            ];
            for (const [pin, dx, dy, tw, th] of at) {
              const c = pins?.get(pin);
              terminal(x + dx, y + dy, tw, th, c);
              label(x + dx, y + dy + 2, pin, pin === "87a" ? 4.2 : 5.2, c);
            }
            label(x, y + RELAY_CELL / 2 + 8, `R${i}`, 7);
          },
          RELAY_PITCH + 6,
          top,
        ),
    });
  if (size.fuses)
    sections.push({
      h: tall(size.fuses, 10, 36),
      draw: (top) =>
        rows(
          size.fuses,
          10,
          FUSE_PITCH,
          (i, x, y) => {
            const fuse = parts.fuses.get(i);
            terminal(x, y - 9, 10, 7, fuse?.in);
            box(g, flip * x - 6, y - 5, 12, 10, BLADES[(i - 1) % BLADES.length]!, 2);
            terminal(x, y + 9, 10, 7, fuse?.out);
            label(x, y + 21, String(i), 6.5);
          },
          36,
          top,
        ),
    });
  if (parts.rest.length)
    sections.push({
      h: tall(parts.rest.length, 10, PITCH + 2),
      draw: (top) =>
        rows(
          parts.rest.length,
          10,
          PITCH,
          (i, x, y) => {
            const c = parts.rest[i - 1]!;
            box(g, flip * x - CELL / 2, y - CELL / 2, CELL, CELL, c.colors[0] ?? FLAT.slate, 3);
            label(x, y + 2.6, short(c.label), 6, c);
          },
          PITCH + 2,
          top,
        ),
    });

  const h = 12 + sections.reduce((sum, sec) => sum + sec.h + 8, 0);
  box(g, -w / 2, -h / 2, w, h, FLAT.steel, 6);
  box(g, -w / 2 + 3, -h / 2 + 3, w - 6, h - 6, FLAT.ink, 4);
  let y = -h / 2 + 10;
  for (const sec of sections) {
    sec.draw(y);
    y += sec.h + 8;
  }
  return { w, h };
}
