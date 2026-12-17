import type { Artwork, HarnessDoc, HNode } from "@/core/types";
import { tableForNode } from "@/core/doc";
import { type ConnectorSymbol, connectorSymbol, registerConnectorSymbol } from "./connectors";
import { FLAT, box, dot, path, stripe } from "./flat";
import "./parts";
import { el } from "./svg";

/**
 * Connector bodies that look like what is in the hand, in the flat style of
 * `flat.ts`. Same ground rules as the built-in symbols: the wire comes in from
 * the right, the origin is on the node, the body grows towards negative x.
 */
const entry = (g: SVGGElement, height: number): void => {
  box(g, -5, -3.5, 7, 7, FLAT.slate, 1);
  for (let i = 0; i < 3; i++) box(g, -7 - i * 2.4, -height / 2, 1.6, height, FLAT.slate, 0.8);
};

/** Cavities in two rows, as many as the table has, so a 37-way does not look like a 2-way. */
function cavities(g: SVGGElement, x: number, width: number, height: number, pins: number): void {
  const rows = pins > 2 ? 2 : 1;
  const cols = Math.max(1, Math.min(Math.floor(width / 3), Math.ceil(pins / rows)));
  const step = width / cols;
  const size = Math.min(step - 1, height / rows - 1.4, 3.6);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols && r * cols + c < Math.max(pins, 1); c++)
      box(
        g,
        x + step * (c + 0.5) - size / 2,
        (height / rows) * (r + 0.5) - height / 2 - size / 2,
        size,
        size,
        FLAT.hole,
        0.6,
      );
}

type Shape = Omit<ConnectorSymbol, "labelKey">;

const SHAPES: Shape[] = [
  {
    id: "sealed",
    role: "housing",
    tip: 46,
    draw(g, pins = 4) {
      entry(g, 15);
      box(g, -30, -13, 14, 6, FLAT.steel, 1.5);
      box(g, -35, -10, 24, 20, FLAT.ash, 2.5);
      box(g, -42, -8, 8, 16, FLAT.steel, 1);
      box(g, -45, -5.5, 4, 11, FLAT.amber, 1);
      cavities(g, -33, 20, 14, pins);
    },
  },
  {
    id: "sealed-flange",
    role: "housing",
    tip: 48,
    draw(g, pins = 4) {
      entry(g, 15);
      box(g, -27, -10, 16, 20, FLAT.ash, 2.5);
      box(g, -32, -17, 5, 34, FLAT.steel, 1.5);
      box(g, -47, -11.5, 15, 23, FLAT.ash, 2);
      cavities(g, -45, 11, 16, pins);
    },
  },
  {
    id: "slim",
    role: "housing",
    tip: 42,
    draw(g, pins = 3) {
      entry(g, 12);
      box(g, -27, -11, 9, 5, FLAT.steel, 1);
      box(g, -37, -8, 26, 16, FLAT.ink, 3);
      box(g, -41, -6, 5, 12, FLAT.red, 1);
      cavities(g, -35, 22, 10, pins);
    },
  },
  {
    id: "round-plastic",
    role: "housing",
    tip: 50,
    draw(g, pins = 16) {
      box(g, -5, -4.5, 7, 9, FLAT.slate, 1);
      path(g, "M-4,-6 L-16,-10 V10 L-4,6 Z", FLAT.ink);
      box(g, -23, -11.5, 8, 23, FLAT.slate, 1);
      box(g, -49, -11, 12, 22, FLAT.ink, 1.5);
      box(g, -38, -14, 16, 28, FLAT.steel, 2.5);
      for (let y = -10.5; y <= 10.5; y += 4.2) stripe(g, -37, y, -23, y, FLAT.slate, 1.6);
      cavities(g, -48, 9, 18, Math.min(pins, 6));
    },
  },
  {
    id: "round-metal",
    role: "housing",
    tip: 52,
    draw(g, pins = 16) {
      box(g, -6, -5, 8, 10, FLAT.steel, 1);
      path(g, "M-5,-6 L-13,-9.5 V9.5 L-5,6 Z", FLAT.ash);
      box(g, -20, -10.5, 8, 21, FLAT.pale, 1);
      box(g, -35, -13, 16, 26, FLAT.ash, 2);
      for (let x = -32.5; x <= -21; x += 2.8) stripe(g, x, -12, x, 12, FLAT.steel, 1.2);
      box(g, -51, -10.5, 14, 21, FLAT.pale, 1.5);
      box(g, -38, -11.5, 3, 23, FLAT.amber, 0.5);
      cavities(g, -50, 10, 17, Math.min(pins, 6));
    },
  },
  {
    id: "injector",
    role: "housing",
    tip: 42,
    draw(g) {
      path(g, "M2,-3.5 L-10,-6 V6 L2,3.5 Z", FLAT.ink);
      // the wire clip that holds it on the injector
      box(g, -37, -13.5, 6, 27, FLAT.pale, 1.5);
      box(g, -41, -11, 14, 22, FLAT.ink, 2);
      box(g, -27, -9, 17, 18, FLAT.slate, 2);
      cavities(g, -39, 9, 10, 2);
    },
  },
  {
    id: "coil",
    role: "housing",
    tip: 44,
    draw(g, pins = 4) {
      entry(g, 12);
      path(g, "M-14,-9 L-18,-14 H-32 L-34,-9 Z", FLAT.steel);
      box(g, -43, -10, 32, 20, FLAT.ink, 2);
      box(g, -41, -5.5, 28, 11, FLAT.slate, 1.5);
      const n = Math.max(1, Math.min(pins, 6));
      for (let i = 0; i < n; i++) box(g, -29 + (i - (n - 1) / 2) * (26 / n), -2.5, 3, 5, FLAT.hole, 0.5);
    },
  },
  {
    id: "sensor",
    role: "housing",
    tip: 38,
    draw(g, pins = 3) {
      entry(g, 11);
      box(g, -29, -11, 11, 5, FLAT.blue, 1);
      box(g, -37, -8.5, 26, 17, FLAT.slate, 8);
      const n = Math.max(1, Math.min(pins, 5));
      for (let i = 0; i < n; i++) dot(g, -24 + (i - (n - 1) / 2) * 4.6, 0.5, 1.7, FLAT.hole);
    },
  },
  {
    id: "ecu",
    role: "housing",
    tip: 72,
    draw(g, pins = 35) {
      box(g, -4, -8, 6, 16, FLAT.slate, 1);
      box(g, -24, -17, 20, 34, FLAT.ink, 2);
      cavities(g, -22, 16, 30, pins);
      box(g, -71, -24, 44, 48, FLAT.ash, 3);
      box(g, -29, -20, 6, 40, FLAT.amber, 1);
      for (let y = -18; y <= 18; y += 6) box(g, -67, y - 1.5, 33, 3, FLAT.steel, 1.5);
    },
  },
  {
    id: "fusebox",
    role: "housing",
    tip: 66,
    draw(g) {
      box(g, -6, -6, 8, 12, FLAT.slate, 1);
      box(g, -65, -22, 59, 44, FLAT.ink, 4);
      for (let i = 0; i < 4; i++) box(g, -61 + i * 13.2, -18, 11, 15, FLAT.ash, 1);
      [FLAT.red, FLAT.blue, FLAT.brass, FLAT.green, FLAT.red, FLAT.amber, FLAT.blue, FLAT.brass].forEach(
        (c, i) => box(g, -61 + i * 6.6, 3, 4.6, 13, c, 1),
      );
    },
  },
  {
    id: "relay",
    role: "housing",
    tip: 38,
    draw(g) {
      for (const y of [-8, 0, 8]) box(g, -10, y - 1.8, 11, 3.6, FLAT.brass, 0.5);
      box(g, -37, -14, 28, 28, FLAT.ink, 3);
      el(
        "path",
        { d: "M-32,6 H-26 L-18,-3 M-18,6 H-14", fill: "none", stroke: FLAT.pale, "stroke-width": 1.8 },
        g,
      );
    },
  },
  {
    id: "switch",
    role: "housing",
    tip: 32,
    draw(g) {
      box(g, -10, -2.5, 11, 5, FLAT.brass, 1);
      box(g, -31, -8, 9, 16, FLAT.red, 2);
      box(g, -24, -11, 15, 22, FLAT.ink, 2);
    },
  },
  {
    id: "battery",
    role: "termination",
    tip: 42,
    draw(g) {
      box(g, -16, -5, 17, 10, FLAT.brass, 1.5);
      dot(g, -30, 0, 11, FLAT.ash);
      box(g, -22, -8, 8, 16, FLAT.steel, 1);
      box(g, -20, -11, 3.5, 22, FLAT.slate, 1);
      dot(g, -30, 0, 6, FLAT.hole);
    },
  },
  {
    // the earth sign everyone reads, on the eye that is bolted down
    id: "ground",
    role: "termination",
    tip: 64,
    draw(g) {
      path(g, "M-16,-4 L-22,-9 A10.5,10.5 0 1 0 -22,9 L-16,4 Z", FLAT.brass);
      box(g, -18, -5.5, 20, 11, FLAT.brassDark, 2);
      dot(g, -28, 0, 5, FLAT.hole);
      // along the cable, past the eye: upright whenever the cable comes from above
      stripe(g, -38, 0, -50, 0, FLAT.ink, 2.6);
      stripe(g, -50, -14, -50, 14, FLAT.ink, 3);
      stripe(g, -56, -9, -56, 9, FLAT.ink, 3);
      stripe(g, -62, -4, -62, 4, FLAT.ink, 3);
    },
  },
  {
    id: "lug",
    role: "termination",
    tip: 40,
    draw(g) {
      path(g, "M-16,-4 L-22,-9 A10.5,10.5 0 1 0 -22,9 L-16,4 Z", FLAT.brass);
      box(g, -18, -5.5, 20, 11, FLAT.brassDark, 2);
      stripe(g, -13, -5.5, -13, 5.5, FLAT.brass, 2);
      stripe(g, -8, -5.5, -8, 5.5, FLAT.brass, 2);
      dot(g, -28, 0, 5, FLAT.hole);
    },
  },
];

for (const shape of SHAPES) registerConnectorSymbol({ ...shape, labelKey: `style.${shape.id}` });

/* ---------------- pictures brought in ---------------- */

const ART = "art:";
export const artStyle = (id: string): string => ART + id;

/** A picture as a symbol: an `<image>`, in which nothing inside the file can run or call out. */
export function artSymbol(art: Artwork): ConnectorSymbol {
  const sideways = art.turn % 2 === 1;
  const scale = art.size / (sideways ? art.h : art.w);
  const w = art.w * scale;
  const h = art.h * scale;
  return {
    id: artStyle(art.id),
    labelKey: art.name,
    tip: art.size + 2,
    draw(g) {
      el("line", { x1: -4, y1: 0, x2: 2, y2: 0, stroke: FLAT.steel, "stroke-width": 4 }, g);
      const image = el("image", {
        x: -w / 2,
        y: -h / 2,
        width: w,
        height: h,
        transform: `translate(${-art.size / 2 - 1},0) rotate(${art.turn * 90})`,
      });
      image.setAttribute("href", art.src);
      g.appendChild(image);
    },
  };
}

/** What a connector is drawn with; the plain plug when its style is not known here. */
export function symbolOf(doc: HarnessDoc, node: HNode): ConnectorSymbol | undefined {
  if (node.style.startsWith(ART)) {
    const art = doc.art?.find((a) => artStyle(a.id) === node.style);
    if (art) return artSymbol(art);
  }
  return connectorSymbol(node.style) ?? connectorSymbol("plug");
}

/** How many cavities its table lists; undefined with no table, for the shape to choose. */
export const pinsOf = (doc: HarnessDoc, node: HNode): number | undefined =>
  tableForNode(doc, node.id)?.rows.length || undefined;

/** How far its nose is from its node, at the size the drawing has them. */
export const tipOf = (doc: HarnessDoc, node: HNode): number =>
  (symbolOf(doc, node)?.tip ?? 40) * (doc.symbolScale ?? 1);
