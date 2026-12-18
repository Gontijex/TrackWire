import { registerConnectorSymbol } from "./connectors";
import { FLAT, box, dot, path, plugEnd, stripe } from "./flat";

/**
 * The parts of `core/parts.ts` as they are recognised on the bench: flat shapes
 * in three or four tones, no outlines, and colour only where the real part has
 * it. They start from the same plug, and grow away from the wire.
 */
type Draw = (g: SVGGElement, pins: number) => void;

/** Towers the plug leads go on, side by side along the far face. */
const towers = (g: SVGGElement, x: number, n: number, step: number): void => {
  for (let i = 0; i < n; i++) {
    const y = (i - (n - 1) / 2) * step;
    box(g, x - 9, y - 3, 10, 6, FLAT.steel, 1.5);
    box(g, x - 12, y - 2, 4, 4, FLAT.brass, 1);
  }
};

/** A coil that sits on its own plug: head, stem and rubber end. */
const pencil = (g: SVGGElement, head: string, trim: string): void => {
  box(g, -40, -13, 24, 26, head, 4);
  box(g, -36, -20, 11, 9, trim, 3);
  dot(g, -30.5, -16, 2.2, FLAT.ink);
  box(g, -33, -8, 4, 16, trim, 1);
  box(g, -62, -6.5, 23, 13, FLAT.slate);
  box(g, -56, -6.5, 3, 13, FLAT.steel, 0);
  box(g, -74, -8, 13, 16, FLAT.ink, 3);
};

const pack = (g: SVGGElement, n: number, body: string): void => {
  const half = Math.max(18, n * 4.5 + 2);
  box(g, -52, -half, 36, half * 2, body, 4);
  box(g, -46, -half + 5, 22, half * 2 - 10, FLAT.ink, 3);
  for (const y of [-half + 8, 0, half - 8]) stripe(g, -42, y, -28, y, FLAT.steel, 2);
  towers(g, -52, n, (half * 2 - 8) / n);
};

/** An injector seen from the side, with its plug coming in halfway up. */
const injector = (g: SVGGElement, cap: string, capDark: string): void => {
  box(g, -24, -5, 10, 10, FLAT.steel);
  box(g, -38, -10, 16, 18, FLAT.ash);
  box(g, -40, -24, 20, 12, cap);
  stripe(g, -41, -20, -19, -20, capDark, 2);
  stripe(g, -41, -16, -19, -16, capDark, 2);
  box(g, -42, -28, 24, 5, FLAT.slate, 2.5);
  box(g, -40, 8, 20, 10, cap);
  box(g, -42, 17, 24, 5, FLAT.slate, 2.5);
  box(g, -34, 22, 8, 6, FLAT.steel, 1);
};

const probe = (g: SVGGElement, tip: string, long: number): void => {
  box(g, -32, -9, 16, 18, FLAT.slate, 3);
  box(g, -36, -20, 9, 24, FLAT.steel, 4);
  dot(g, -31.5, -15, 2.4, FLAT.pale);
  box(g, -36 - long, -6.5, long + 2, 13, FLAT.ash);
  stripe(g, -42, -6.5, -42, 6.5, FLAT.ink, 2.4);
  box(g, -42 - long, -5, 7, 10, tip);
};

/** A throttle body: the bore with its plate, and what moves it on either side. */
const bore = (g: SVGGElement, x: number): void => {
  box(g, x - 25, -25, 50, 50, FLAT.ash, 8);
  for (const dx of [-20, 20]) for (const y of [-20, 20]) dot(g, x + dx, y, 2.4, FLAT.steel);
  dot(g, x, 0, 21, FLAT.pale);
  dot(g, x, 0, 18, FLAT.hole);
  box(g, x - 18, -6, 36, 12, FLAT.brass, 6);
  box(g, x - 22, -1.6, 44, 3.2, FLAT.brassDark, 1.6);
  dot(g, x - 7, 0, 1.6, FLAT.pale);
  dot(g, x + 7, 0, 1.6, FLAT.pale);
};

/** Worked by a cable: the sensor on one end of the shaft, the cable wheel on the other. */
const throttle = (g: SVGGElement, sensor: string): void => {
  bore(g, -56);
  box(g, -33, -15, 15, 30, sensor, 4);
  box(g, -29, -11, 7, 22, FLAT.slate, 2);
  path(g, "M-81,-12 V16 C-90,16 -96,9 -96,2 C-96,-6 -90,-12 -81,-12 Z", FLAT.steel);
  dot(g, -86, 2, 3, FLAT.pale);
  stripe(g, -93, -5, -93, -26, FLAT.ink, 2.4);
};

/** A battery clamp that comes off by hand: four bolts round it, and a lever to let go. */
const clamp = (g: SVGGElement, grip: string, gripDark: string, plus: boolean): void => {
  path(g, "M-66,-24 C-52,-36 -30,-38 -12,-32 C-8,-30 -9,-26 -13,-26 C-28,-30 -46,-26 -58,-12 Z", grip);
  for (const [x, y] of [
    [-50, -27],
    [-40, -30],
    [-31, -31],
  ] as const)
    dot(g, x, y, 1.8, FLAT.hole);
  path(g, "M-20,-24 C-10,-20 -6,-8 -6,0 C-6,8 -10,20 -20,24 L-34,14 V-14 Z", FLAT.brass);
  dot(g, -42, 0, 16, FLAT.brass);
  box(g, -68, -12, 18, 9, FLAT.brass, 2);
  box(g, -68, 3, 18, 9, FLAT.brass, 2);
  dot(g, -42, 0, 10, FLAT.hole);
  box(g, -56, -3, 10, 6, FLAT.hole, 0);
  box(g, -65, -12, 4, 26, FLAT.pale, 1);
  box(g, -70, 13, 14, 14, grip, 2);
  for (const x of [-67, -63, -59]) stripe(g, x, 14, x, 26, gripDark, 1.4);
  dot(g, -63, -20, 8.5, grip);
  dot(g, -63, -20, 4.5, FLAT.pale);
  for (const [x, y] of [
    [-20, -19],
    [-12, -7],
    [-12, 7],
    [-20, 19],
  ] as const) {
    dot(g, x, y, 6, FLAT.pale);
    dot(g, x, y, 4, FLAT.ash);
    dot(g, x, y, 2, FLAT.slate);
  }
  stripe(g, -30, 0, -22, 0, FLAT.brassDark, 2);
  if (plus) stripe(g, -26, -4, -26, 4, FLAT.brassDark, 2);
};

/** A solenoid: a can with its coil showing, the plug on one end and the valve on the other. */
const solenoid = (g: SVGGElement, can: string, band: string, valve: string): void => {
  box(g, -30, -8, 14, 16, FLAT.slate, 2);
  box(g, -58, -13, 30, 26, can, 5);
  for (const x of [-52, -46, -40]) stripe(g, x, -13, x, 13, band, 2);
  box(g, -70, -7, 13, 14, valve, 2);
  box(g, -76, -3.5, 7, 7, FLAT.steel, 1);
};

/** A wheel sensor: a flat body with a fixing ear, and the pole that faces the tone ring. */
const wheel = (g: SVGGElement, tip: string): void => {
  box(g, -34, -7, 18, 14, FLAT.slate, 3);
  box(g, -46, -12, 13, 24, FLAT.ink, 4);
  path(g, "M-44,-12 L-36,-24 A5,5 0 0 1 -28,-20 L-34,-12 Z", FLAT.ash);
  dot(g, -33, -20, 2, FLAT.hole);
  box(g, -66, -5, 21, 10, FLAT.ink, 2);
  box(g, -70, -4, 5, 8, tip, 1.5);
};

const threaded = (g: SVGGElement, body: string, dark: string): void => {
  box(g, -30, -8, 14, 16, FLAT.slate);
  box(g, -38, -12, 9, 24, body, 1.5);
  stripe(g, -33.5, -12, -33.5, 12, dark, 1.6);
  box(g, -54, -7, 16, 14, body, 1);
  for (let x = -51; x < -39; x += 3.5) stripe(g, x, -7, x, 7, dark, 1.3);
  box(g, -62, -4, 9, 8, body, 2);
};

const SHAPES: Record<string, { tip: number; half?: number; bare?: boolean; draw: Draw }> = {
  "coil-r8": { tip: 75, draw: (g) => pencil(g, FLAT.red, FLAT.redDark) },
  "coil-gol": { tip: 75, draw: (g) => pencil(g, FLAT.ink, FLAT.slate) },
  "coil-marea": { tip: 75, draw: (g) => pencil(g, FLAT.slate, FLAT.ink) },
  "coil-onix": {
    tip: 66,
    half: 24,
    draw(g) {
      box(g, -50, -18, 34, 36, FLAT.ink, 4);
      box(g, -44, -24, 22, 8, FLAT.ash, 1);
      box(g, -44, 16, 22, 8, FLAT.ash, 1);
      for (const x of [-40, -35, -30]) stripe(g, x, -24, x, -17, FLAT.steel, 1.4);
      for (const x of [-40, -35, -30]) stripe(g, x, 17, x, 24, FLAT.steel, 1.4);
      box(g, -43, -10, 20, 20, FLAT.slate, 3);
      box(g, -60, -6, 11, 12, FLAT.slate);
      box(g, -65, -3.5, 6, 7, FLAT.brass, 1);
    },
  },
  "coil-corsa": { tip: 65, half: 20, draw: (g) => pack(g, 4, FLAT.slate) },
  "coil-celta": { tip: 65, half: 20, draw: (g) => pack(g, 4, FLAT.ash) },
  "coil-golf": { tip: 65, half: 20, draw: (g) => pack(g, 4, FLAT.steel) },
  "coil-vr6": { tip: 65, half: 29, draw: (g) => pack(g, 6, FLAT.steel) },
  "coil-corsa-square": {
    tip: 62,
    half: 22,
    draw(g) {
      box(g, -61, -22, 45, 44, FLAT.slate, 5);
      for (const x of [-49, -29])
        for (const y of [-11, 11]) {
          dot(g, x, y, 8, FLAT.ink);
          dot(g, x, y, 4, FLAT.steel);
          dot(g, x, y, 2, FLAT.brass);
        }
    },
  },
  distributor: {
    tip: 70,
    half: 25,
    draw(g) {
      dot(g, -44, 0, 25, FLAT.steel);
      dot(g, -44, 0, 21, FLAT.rust);
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        dot(g, -44 + Math.cos(a) * 14, Math.sin(a) * 14, 5, FLAT.rustDark);
        dot(g, -44 + Math.cos(a) * 14, Math.sin(a) * 14, 2, FLAT.brass);
      }
      dot(g, -44, 0, 5.5, FLAT.rustDark);
      dot(g, -44, 0, 2.2, FLAT.brass);
    },
  },
  "injector-ev1": { tip: 43, half: 28, draw: (g) => injector(g, FLAT.red, FLAT.redDark) },
  "injector-ev6": { tip: 43, half: 28, draw: (g) => injector(g, FLAT.teal, FLAT.tealDark) },
  pump: {
    tip: 74,
    draw(g) {
      box(g, -60, -13, 44, 26, FLAT.ash, 3);
      box(g, -26, -13, 10, 26, FLAT.ink, 3);
      box(g, -60, -13, 7, 26, FLAT.slate, 3);
      stripe(g, -50, -6, -30, -6, FLAT.pale, 3);
      box(g, -73, -4, 14, 8, FLAT.steel);
      box(g, -70, -6, 3, 12, FLAT.slate, 1);
    },
  },
  flex: {
    tip: 48,
    half: 30,
    draw(g) {
      box(g, -36, -30, 10, 60, FLAT.steel, 2);
      box(g, -38, -25, 14, 3, FLAT.ash, 1);
      box(g, -38, 22, 14, 3, FLAT.ash, 1);
      box(g, -46, -16, 30, 32, FLAT.slate, 4);
      path(g, "M-31,-9 C-26,-2 -24,1 -24,4 A7,7 0 0 1 -38,4 C-38,1 -36,-2 -31,-9 Z", FLAT.green);
    },
  },
  "crank-vr": { tip: 66, draw: (g) => probe(g, FLAT.ink, 22) },
  "crank-hall": { tip: 66, draw: (g) => probe(g, FLAT.blue, 22) },
  "cam-hall": { tip: 56, draw: (g) => probe(g, FLAT.amber, 12) },
  "tps-gol": { tip: 98, half: 28, draw: (g) => throttle(g, FLAT.ink) },
  "tps-corsa": { tip: 98, half: 28, draw: (g) => throttle(g, FLAT.blue) },
  throttle: {
    tip: 86,
    half: 32,
    draw(g) {
      bore(g, -59);
      box(g, -62, 17, 44, 14, FLAT.steel, 6);
      box(g, -62, 17, 7, 14, FLAT.slate, 3);
      box(g, -38, -27, 22, 42, FLAT.ink, 5);
      box(g, -34, -22, 14, 12, FLAT.teal, 2);
    },
  },
  "battery-pos": { tip: 74, half: 35, bare: true, draw: (g) => clamp(g, FLAT.red, FLAT.redDark, true) },
  "battery-neg": { tip: 74, half: 35, bare: true, draw: (g) => clamp(g, FLAT.ink, FLAT.hole, false) },
  "lambda-42": {
    tip: 74,
    draw(g) {
      box(g, -36, -7, 20, 14, FLAT.ash);
      box(g, -45, -13, 10, 26, FLAT.brass, 1.5);
      stripe(g, -40, -13, -40, 13, FLAT.brassDark, 1.6);
      box(g, -55, -9, 10, 18, FLAT.ash, 1);
      box(g, -73, -6.5, 18, 13, FLAT.pale, 3);
      for (const x of [-68, -62]) for (const y of [-2.6, 2.6]) dot(g, x, y, 1.5, FLAT.slate);
    },
  },
  "lambda-narrow": {
    tip: 70,
    draw(g) {
      box(g, -34, -6, 18, 12, FLAT.slate);
      box(g, -43, -12, 10, 24, FLAT.ash, 1.5);
      stripe(g, -38, -12, -38, 12, FLAT.steel, 1.6);
      box(g, -53, -8, 10, 16, FLAT.ash, 1);
      box(g, -69, -5.5, 17, 11, FLAT.ash, 2.5);
      for (const x of [-64, -59]) stripe(g, x, -5.5, x, 5.5, FLAT.steel, 1.4);
    },
  },
  vvt: { tip: 78, draw: (g) => solenoid(g, FLAT.ink, FLAT.slate, FLAT.brass) },
  vtec: { tip: 78, draw: (g) => solenoid(g, FLAT.slate, FLAT.ink, FLAT.pale) },
  "vtec-switch": { tip: 63, draw: (g) => threaded(g, FLAT.steel, FLAT.slate) },
  solenoid: { tip: 78, draw: (g) => solenoid(g, FLAT.ash, FLAT.steel, FLAT.steel) },
  nitrous: {
    tip: 84,
    half: 24,
    draw(g) {
      box(g, -30, -8, 14, 16, FLAT.slate, 2);
      box(g, -58, -15, 30, 30, FLAT.ink, 5);
      for (const x of [-52, -46, -40]) stripe(g, x, -15, x, 15, FLAT.slate, 2);
      box(g, -74, -22, 18, 44, FLAT.pale, 3);
      box(g, -71, -26, 12, 5, FLAT.blue, 1.5);
      box(g, -71, 21, 12, 5, FLAT.blue, 1.5);
      box(g, -84, -5, 11, 10, FLAT.blue, 1.5);
    },
  },
  "abs-vr": { tip: 70, draw: (g) => wheel(g, FLAT.ink) },
  "abs-active": { tip: 70, draw: (g) => wheel(g, FLAT.blue) },
  traction: {
    tip: 70,
    half: 22,
    draw(g) {
      box(g, -34, -10, 18, 20, FLAT.slate, 3);
      box(g, -42, -18, 10, 36, FLAT.steel, 2);
      dot(g, -56, 0, 15, FLAT.ink);
      dot(g, -56, 0, 11, FLAT.slate);
      stripe(g, -56, 0, -64, -7, FLAT.amber, 3);
      for (let i = 0; i < 5; i++) {
        const a = Math.PI * (0.9 + i * 0.3);
        dot(g, -56 + Math.cos(a) * 18.5, Math.sin(a) * 18.5, 1.4, FLAT.ash);
      }
    },
  },
  map: {
    tip: 64,
    draw(g) {
      box(g, -48, -17, 32, 34, FLAT.ink, 4);
      box(g, -42, -11, 20, 22, FLAT.slate, 2);
      for (const y of [-5, 0, 5]) stripe(g, -38, y, -27, y, FLAT.ash, 1.8);
      box(g, -62, -4, 15, 8, FLAT.steel);
      box(g, -58, -5.5, 3, 11, FLAT.ash, 1);
    },
  },
  temperature: { tip: 63, draw: (g) => threaded(g, FLAT.brass, FLAT.brassDark) },
  pressure: { tip: 63, draw: (g) => threaded(g, FLAT.ash, FLAT.steel) },
  // stainless body with a hex, a Superseal plug on the back
  ps10: {
    tip: 66,
    draw(g) {
      box(g, -28, -9, 12, 18, FLAT.ink, 2);
      box(g, -40, -11, 13, 22, FLAT.pale, 2);
      stripe(g, -40, -4, -27, -4, FLAT.ash, 1.2);
      stripe(g, -40, 4, -27, 4, FLAT.ash, 1.2);
      box(g, -50, -13, 10, 26, FLAT.ash, 1);
      stripe(g, -45, -13, -45, 13, FLAT.steel, 1.4);
      box(g, -60, -4.5, 10, 9, FLAT.pale, 1.5);
      for (let x = -58; x < -51; x += 2.5) stripe(g, x, -4.5, x, 4.5, FLAT.ash, 1);
    },
  },
  lambda: {
    tip: 74,
    draw(g) {
      box(g, -36, -7, 20, 14, FLAT.ash);
      box(g, -45, -13, 10, 26, FLAT.pale, 1.5);
      stripe(g, -40, -13, -40, 13, FLAT.ash, 1.6);
      box(g, -55, -9, 10, 18, FLAT.ash, 1);
      box(g, -73, -6.5, 18, 13, FLAT.pale, 3);
      for (const x of [-68, -62]) for (const y of [-2.6, 2.6]) dot(g, x, y, 1.5, FLAT.slate);
    },
  },
  speed: {
    tip: 62,
    draw(g) {
      box(g, -38, -13, 22, 26, FLAT.slate, 4);
      box(g, -46, -9, 9, 18, FLAT.ash, 1);
      box(g, -61, -3, 16, 6, FLAT.steel, 1);
      box(g, -58, -6, 6, 12, FLAT.pale, 1);
    },
  },
  "idle-pwm": {
    tip: 72,
    half: 26,
    draw(g) {
      box(g, -50, -12, 34, 24, FLAT.ash, 4);
      box(g, -24, -12, 8, 24, FLAT.ink, 3);
      box(g, -62, -26, 12, 52, FLAT.steel, 3);
      box(g, -64, -22, 16, 3, FLAT.ash, 1);
      box(g, -64, 19, 16, 3, FLAT.ash, 1);
      box(g, -71, -7, 10, 14, FLAT.slate);
    },
  },
  "idle-step": {
    tip: 70,
    draw(g) {
      box(g, -42, -14, 26, 28, FLAT.slate, 4);
      box(g, -46, -18, 6, 36, FLAT.steel, 2);
      box(g, -58, -4, 13, 8, FLAT.ash, 1);
      for (const x of [-49, -53, -57]) stripe(g, x, -8, x + 2, 8, FLAT.pale, 1.6);
      path(g, "M-57,-8 L-69,-2.5 V2.5 L-57,8 Z", FLAT.pale);
    },
  },
  fan: {
    tip: 76,
    half: 29,
    draw(g) {
      box(g, -74, -28, 56, 56, FLAT.steel, 5);
      for (const x of [-70, -22]) for (const y of [-24, 24]) dot(g, x, y, 1.6, FLAT.pale);
      dot(g, -46, 0, 29, FLAT.slate);
      dot(g, -46, 0, 25, FLAT.pale);
      for (let i = 0; i < 6; i++)
        path(
          g,
          "M2,-5 C6,-10 5,-16 10,-21 C3,-25 -6,-21 -7,-14 C-8,-9 -5,-6 -3,-4 Z",
          i % 2 ? FLAT.steel : FLAT.ash,
          `translate(-46,0) rotate(${i * 60})`,
        );
      dot(g, -46, 0, 5.5, FLAT.ink);
    },
  },
  starter: {
    tip: 82,
    half: 22,
    draw(g) {
      box(g, -62, -22, 40, 16, FLAT.slate, 4);
      box(g, -24, -17, 8, 6, FLAT.brass, 1);
      box(g, -64, -5, 48, 26, FLAT.ash, 5);
      box(g, -30, -5, 5, 26, FLAT.steel, 0);
      box(g, -72, -18, 10, 38, FLAT.steel, 3);
      box(g, -81, 2, 10, 12, FLAT.pale, 1);
      for (const y of [5, 8, 11]) stripe(g, -81, y, -72, y, FLAT.steel, 1);
    },
  },
  alternator: {
    tip: 78,
    half: 23,
    draw(g) {
      box(g, -62, -23, 44, 46, FLAT.ash, 9);
      box(g, -44, -23, 8, 46, FLAT.steel, 0);
      for (const x of [-56, -50, -30, -24]) for (const y of [-12, 0, 12]) box(g, x, y - 4, 3, 8, FLAT.ink, 1);
      box(g, -77, -14, 14, 28, FLAT.slate, 2);
      for (const x of [-73, -70, -67]) stripe(g, x, -14, x, 14, FLAT.ash, 1.2);
    },
  },
  compressor: {
    tip: 78,
    half: 27,
    draw(g) {
      box(g, -56, -20, 40, 40, FLAT.ash, 6);
      box(g, -42, -27, 10, 8, FLAT.steel, 1);
      box(g, -28, -27, 8, 8, FLAT.steel, 1);
      stripe(g, -48, -8, -22, -8, FLAT.pale, 3);
      box(g, -70, -24, 14, 48, FLAT.slate, 3);
      box(g, -77, -13, 8, 26, FLAT.steel, 2);
    },
  },
  key: {
    tip: 76,
    draw(g) {
      box(g, -40, -15, 24, 30, FLAT.slate, 5);
      box(g, -44, -17, 6, 34, FLAT.ash, 2);
      path(g, "M-43,-4 H-56 V4 H-53 L-51,1.5 H-48 L-46,4 H-43 Z", FLAT.pale);
      box(g, -75, -11, 20, 22, FLAT.ink, 5);
      box(g, -70, -5, 4, 10, FLAT.pale, 2);
    },
  },
};

for (const [id, shape] of Object.entries(SHAPES))
  registerConnectorSymbol({
    id: `part-${id}`,
    labelKey: `part.${id}`,
    tip: shape.tip,
    ...(shape.half ? { half: shape.half } : {}),
    // in the gallery they have shelves of their own, by what they do
    hidden: true,
    draw(g, pins = 2) {
      shape.draw(g, pins);
      // a battery cable ends in an eye under a bolt, not in a plug
      if (shape.bare) box(g, -13, -4.5, 15, 9, FLAT.brassDark, 1.5);
      else plugEnd(g);
    },
  });
