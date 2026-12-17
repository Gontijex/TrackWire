import type { Artwork, HarnessDoc, HNode } from "@/core/types";
import { tableForNode } from "@/core/doc";
import { type ConnectorSymbol, connectorSymbol, registerConnectorSymbol } from "./connectors";
import { type Attrs, el } from "./svg";

/**
 * Connector bodies that look like what is in the hand.
 *
 * Same ground rules as the built-in symbols: the wire comes in from the right,
 * the origin is on the node and the body grows towards negative x. The greys are
 * fixed, like the built-in ones, and sit halfway between the two sheets: a body
 * that was right on white only would disappear on the dark one.
 */
const C = {
  black: "#343b45",
  dark: "#4b5563",
  mid: "#8a94a2",
  light: "#c9d2dc",
  edge: "#5b6773",
  hole: "#1c2129",
  amber: "#e8942a",
  red: "#c94a45",
  brass: "#d9b566",
  brassEdge: "#7a5c22",
  blue: "#5f7fa8",
} as const;

const box = (
  g: SVGGElement,
  x: number,
  y: number,
  width: number,
  height: number,
  fill: string,
  more: Attrs = {},
): void => {
  el("rect", { x, y, width, height, rx: 1.5, fill, stroke: C.edge, "stroke-width": 1, ...more }, g);
};
const line = (
  g: SVGGElement,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  stroke: string = C.edge,
): void => {
  el("line", { x1, y1, x2, y2, stroke, "stroke-width": 1 }, g);
};
const path = (g: SVGGElement, d: string, fill: string, stroke: string = C.edge): void => {
  el("path", { d, fill, stroke, "stroke-width": 1, "stroke-linejoin": "round" }, g);
};
/** The seal and the short length of cable every body starts from. */
const entry = (g: SVGGElement, height: number, x = -5): void => {
  box(g, x, -3, 7, 6, C.dark, { rx: 1 });
  for (let i = 0; i < 3; i++)
    box(g, x - 2 - i * 2.2, -height / 2, 1.6, height, C.dark, { rx: 0.8, "stroke-width": 0.5 });
};

/** Cavities in two rows, as many as the table has, so a 37-way does not look like a 2-way. */
function cavities(g: SVGGElement, x: number, width: number, height: number, pins: number): void {
  const rows = pins > 2 ? 2 : 1;
  const cols = Math.max(1, Math.min(Math.floor(width / 3), Math.ceil(pins / rows)));
  const step = width / cols;
  const size = Math.min(step - 1, height / rows - 1.4, 3.6);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols && r * cols + c < Math.max(pins, 1); c++)
      el(
        "rect",
        {
          x: x + step * (c + 0.5) - size / 2,
          y: (height / rows) * (r + 0.5) - height / 2 - size / 2,
          width: size,
          height: size,
          rx: 0.6,
          fill: C.hole,
        },
        g,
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
      box(g, -35, -10, 24, 20, C.light, { rx: 2.5 });
      box(g, -30, -13, 14, 4, C.mid, { rx: 1.5 });
      box(g, -42, -8, 8, 16, C.light);
      box(g, -45, -5.5, 4, 11, C.amber, { rx: 1 });
      cavities(g, -33, 20, 14, pins);
    },
  },
  {
    id: "sealed-flange",
    role: "housing",
    tip: 48,
    draw(g, pins = 4) {
      entry(g, 15);
      box(g, -27, -10, 16, 20, C.light, { rx: 2.5 });
      box(g, -32, -17, 5, 34, C.mid, { rx: 1.5 });
      el("circle", { cx: -29.5, cy: -13.5, r: 1.5, fill: C.hole }, g);
      el("circle", { cx: -29.5, cy: 13.5, r: 1.5, fill: C.hole }, g);
      box(g, -47, -11.5, 15, 23, C.light, { rx: 2 });
      cavities(g, -45, 11, 16, pins);
    },
  },
  {
    id: "slim",
    role: "housing",
    tip: 42,
    draw(g, pins = 3) {
      entry(g, 12);
      box(g, -37, -8, 26, 16, C.black, { rx: 3 });
      box(g, -27, -10.5, 9, 4, C.dark);
      box(g, -41, -6, 5, 12, C.red, { rx: 1 });
      cavities(g, -35, 22, 10, pins);
    },
  },
  {
    id: "round-plastic",
    role: "housing",
    tip: 50,
    draw(g, pins = 16) {
      box(g, -5, -4.5, 7, 9, C.dark);
      path(g, "M-5,-6 L-16,-10 V10 L-5,6 Z", C.black);
      box(g, -22, -11.5, 6, 23, C.black);
      box(g, -38, -14, 16, 28, C.dark, { rx: 2.5 });
      for (let y = -10.5; y <= 10.5; y += 3.5) line(g, -37, y, -23, y, C.mid);
      box(g, -49, -11, 11, 22, C.black);
      cavities(g, -48, 9, 18, Math.min(pins, 6));
    },
  },
  {
    id: "round-metal",
    role: "housing",
    tip: 52,
    draw(g, pins = 16) {
      box(g, -6, -5, 8, 10, C.mid);
      path(g, "M-6,-6 L-13,-9.5 V9.5 L-6,6 Z", C.mid);
      box(g, -19, -10.5, 6, 21, C.light);
      box(g, -35, -13, 16, 26, C.mid, { rx: 2 });
      for (let x = -33; x <= -21; x += 2.4) line(g, x, -12, x, 12);
      box(g, -38, -11.5, 3, 23, C.amber, { rx: 0.5 });
      box(g, -51, -10.5, 13, 21, C.light);
      cavities(g, -50, 10, 17, Math.min(pins, 6));
    },
  },
  {
    id: "injector",
    role: "housing",
    tip: 42,
    draw(g) {
      path(g, "M2,-3.5 L-10,-6 V6 L2,3.5 Z", C.black);
      box(g, -27, -9, 17, 18, C.dark, { rx: 2 });
      box(g, -41, -11, 14, 22, C.black, { rx: 2 });
      // the wire clip that holds it on the injector
      el(
        "path",
        {
          d: "M-31,-11 V-13.5 H-37 V-11 M-31,11 V13.5 H-37 V11",
          fill: "none",
          stroke: C.mid,
          "stroke-width": 1.6,
        },
        g,
      );
      cavities(g, -39, 9, 10, 2);
    },
  },
  {
    id: "coil",
    role: "housing",
    tip: 44,
    draw(g, pins = 4) {
      entry(g, 12);
      box(g, -43, -10, 32, 20, C.black, { rx: 2 });
      path(g, "M-14,-10 L-18,-14 H-32 L-34,-10 Z", C.mid);
      box(g, -41, -5.5, 28, 11, C.dark);
      const n = Math.max(1, Math.min(pins, 6));
      for (let i = 0; i < n; i++) box(g, -29 + (i - (n - 1) / 2) * (26 / n), -2.5, 3, 5, C.hole, { rx: 0.5 });
    },
  },
  {
    id: "sensor",
    role: "housing",
    tip: 38,
    draw(g, pins = 3) {
      entry(g, 11);
      box(g, -37, -8.5, 26, 17, C.dark, { rx: 8 });
      box(g, -29, -11, 11, 3.5, C.blue, { rx: 1 });
      const n = Math.max(1, Math.min(pins, 5));
      for (let i = 0; i < n; i++)
        el("circle", { cx: -24 + (i - (n - 1) / 2) * 4.6, cy: 0.5, r: 1.7, fill: C.hole }, g);
    },
  },
  {
    id: "ecu",
    role: "housing",
    tip: 72,
    draw(g, pins = 35) {
      box(g, -4, -8, 6, 16, C.dark);
      box(g, -24, -17, 20, 34, C.black, { rx: 2 });
      cavities(g, -22, 16, 30, pins);
      box(g, -29, -20, 6, 40, C.amber, { rx: 1 });
      box(g, -71, -24, 42, 48, C.mid, { rx: 3 });
      for (let y = -19; y <= 19; y += 4.75) line(g, -67, y, -33, y, C.edge);
    },
  },
  {
    id: "fusebox",
    role: "housing",
    tip: 66,
    draw(g) {
      box(g, -6, -6, 8, 12, C.dark);
      box(g, -65, -22, 59, 44, C.black, { rx: 4 });
      for (let i = 0; i < 4; i++) box(g, -61 + i * 13.2, -18, 11, 15, C.mid, { rx: 1 });
      ["#c94a45", "#4f7fc0", "#e0c23a", "#58a46a", "#c94a45", "#e8942a", "#4f7fc0", "#e0c23a"].forEach(
        (c, i) => box(g, -61 + i * 6.6, 3, 4.6, 13, c, { rx: 1, "stroke-width": 0.6 }),
      );
    },
  },
  {
    id: "relay",
    role: "housing",
    tip: 38,
    draw(g) {
      for (const y of [-7, 0, 7]) box(g, -9, y - 1.5, 10, 3, C.brass, { stroke: C.brassEdge, rx: 0.5 });
      box(g, -37, -14, 28, 28, C.black, { rx: 2 });
      el(
        "path",
        { d: "M-32,6 H-26 L-18,-3 M-18,6 H-14", fill: "none", stroke: C.light, "stroke-width": 1.4 },
        g,
      );
    },
  },
  {
    id: "switch",
    role: "housing",
    tip: 32,
    draw(g) {
      box(g, -9, -2.5, 10, 5, C.brass, { stroke: C.brassEdge });
      box(g, -24, -11, 15, 22, C.black, { rx: 2 });
      box(g, -31, -8, 7, 16, C.red, { rx: 2 });
    },
  },
  {
    id: "battery",
    role: "termination",
    tip: 42,
    draw(g) {
      box(g, -15, -5, 16, 10, C.brass, { stroke: C.brassEdge });
      box(g, -22, -8, 8, 16, C.mid);
      el("circle", { cx: -30, cy: 0, r: 11, fill: C.light, stroke: C.edge, "stroke-width": 1.2 }, g);
      el("circle", { cx: -30, cy: 0, r: 6, fill: C.hole, stroke: C.edge }, g);
      box(g, -20, -11, 3.5, 22, C.mid, { rx: 1 });
    },
  },
  {
    id: "lug",
    role: "termination",
    tip: 40,
    draw(g) {
      box(g, -18, -5.5, 20, 11, C.brass, { stroke: C.brassEdge, rx: 2 });
      line(g, -13, -5, -13, 5, C.brassEdge);
      line(g, -8, -5, -8, 5, C.brassEdge);
      path(g, "M-17,-4 L-22,-9 A10.5,10.5 0 1 0 -22,9 L-17,4 Z", C.brass, C.brassEdge);
      el("circle", { cx: -28, cy: 0, r: 5, fill: C.hole, stroke: C.brassEdge }, g);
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
      el("line", { x1: -4, y1: 0, x2: 2, y2: 0, stroke: C.mid, "stroke-width": 4 }, g);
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
