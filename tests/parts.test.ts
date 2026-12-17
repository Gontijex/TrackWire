import { describe, expect, it } from "vitest";
import { normalizeDoc } from "@/core/doc";
import { PARTS } from "@/core/parts";
import { isShielded, shieldedEnds, shieldTogether, unshield } from "@/core/shield";
import { en } from "@/i18n/en";
import { connectorSymbol, visibleConnectorSymbols } from "@/render/connectors";
import { cavitiesOf, faceOf, faceSpots, FACE_LAYOUTS } from "@/render/faces";
import { elbowOf } from "@/render/finishes";
import "@/render/shapes";

describe("the parts", () => {
  it("each has a drawing, a name and a meaning for every pin", () => {
    for (const part of PARTS) {
      expect(connectorSymbol(part.id), part.id).toBeDefined();
      expect(part.labelKey in en, part.labelKey).toBe(true);
      for (const [, role] of part.pins) expect(`pin.${role}` in en, role).toBe(true);
      expect(new Set(part.pins.map(([pin]) => pin)).size, part.id).toBe(part.pins.length);
    }
  });

  it("stay out of the list of plain connectors, and of the housing table", () => {
    expect(visibleConnectorSymbols().filter((s) => s.id.startsWith("part-"))).toEqual([]);
  });

  // copied from the guides: a slip here is a burnt coil
  it("has the coils wired as their guide has them", () => {
    const pins = (id: string): string =>
      PARTS.find((p) => p.id === id)!
        .pins.map((p) => p.join(":"))
        .join(" ");
    expect(pins("part-coil-r8")).toBe("1:v12 2:batteryNeg 3:ignition 4:headGround");
    expect(pins("part-coil-onix")).toBe("A:headGround B:batteryNeg C:ignition D:v12");
    expect(pins("part-coil-gol")).toBe("1:batteryNeg 2:ignition 3:headGround 4:v12");
    expect(pins("part-coil-corsa")).toBe("A:ignition23 B:ignition14 C:batteryNeg D:v12");
    expect(pins("part-coil-corsa-square")).toBe("1:v12 2:batteryNeg 3:ignition14 4:ignition23");
  });
});

describe("shielded cables", () => {
  const harness = () =>
    normalizeDoc({
      nodes: [
        { id: "a", x: 0, y: 0, kind: "connector", name: "CKP" },
        { id: "b", x: 200, y: 0, kind: "connector", name: "ECU" },
      ],
      segments: [{ id: "s", a: "a", b: "b", cover: "shielded" }],
      tables: [
        {
          id: "t",
          node: "a",
          x: 0,
          y: 0,
          kind: "table",
          rows: [["1"], ["2"], ["3"]],
          shields: [["1", "2", "9"], ["2"]],
        },
      ],
    });

  it("keeps only cavities the table has, each in one cable", () => {
    expect(harness().tables[0]!.shields).toEqual([["1", "2"]]);
  });

  it("counts a wire named from either of its ends, and follows a rename", () => {
    const doc = harness();
    expect(isShielded(shieldedEnds(doc), "CKP.1", "ECU.1")).toBe(true);
    expect(isShielded(shieldedEnds(doc), "ECU.2", "ckp.2 ")).toBe(true);
    expect(isShielded(shieldedEnds(doc), "CKP.3", "ECU.3")).toBe(false);
    doc.nodes[0]!.name = "CRANK";
    expect(isShielded(shieldedEnds(doc), "CRANK.1", "ECU.1")).toBe(true);
  });

  it("moves a cavity from one cable to another, and leaves nothing behind when undone", () => {
    const table = harness().tables[0]!;
    shieldTogether(table, ["2", "3"]);
    expect(table.shields).toEqual([["1"], ["2", "3"]]);
    unshield(table, 0);
    unshield(table, 0);
    expect("shields" in table).toBe(false);
  });
});

describe("a boot left off", () => {
  it("keeps which one it was, and an elbow stops turning the connector", () => {
    const of = (over: object) =>
      normalizeDoc({ nodes: [{ id: "c", x: 0, y: 0, kind: "connector", finish: "elbow-left", ...over }] })
        .nodes[0]!;
    expect(elbowOf(of({}))).not.toBe(0);
    expect(of({ bootOff: true })).toMatchObject({ finish: "elbow-left", bootOff: true });
    expect(elbowOf(of({ bootOff: true }))).toBe(0);
  });
});

describe("the face of a fuse and relay box", () => {
  const box = (rows: string[][], extra: object = {}) =>
    normalizeDoc({
      nodes: [{ id: "c", x: 0, y: 0, kind: "connector", name: "CX", style: "fusebox", ...extra }],
      tables: [{ id: "t", node: "c", x: 0, y: 0, kind: "table", rows }],
    });

  it("counts the places the table uses, and keeps a bigger box when one was picked", () => {
    const rows = [["Rele3pino86"], ["Fusivel12saida"], ["VIA2"], ["ENTRADA"]];
    expect(faceOf(box(rows), box(rows).nodes[0]!)).toMatchObject({
      layout: "box",
      size: { relays: 3, fuses: 12, studs: 2 },
    });
    const big = box(rows, { box: { relays: 8, fuses: 20, studs: 0 } });
    expect(faceOf(big, big.nodes[0]!)!.size).toEqual({ relays: 8, fuses: 20, studs: 2 });
  });

  it("keeps a box size that is whole and within what is sold", () => {
    const doc = box([], { box: { relays: 99, fuses: -3, studs: 2.6 } });
    expect(doc.nodes[0]!.box).toEqual({ relays: 16, fuses: 0, studs: 3 });
    expect(box([], { box: { relays: 0, fuses: 0, studs: 0 } }).nodes[0]!.box).toBeUndefined();
  });
});

describe("the face of a connector", () => {
  it("is there for a part before it has a table, in the arrangement it is known by", () => {
    const doc = normalizeDoc({
      nodes: [{ id: "c", x: 0, y: 0, kind: "connector", name: "C1", style: "part-tps-gol" }],
    });
    const face = faceOf(doc, doc.nodes[0]!)!;
    expect(face.layout).toBe("oval");
    expect(face.cavities.map((c) => c.label)).toEqual(["A", "B", "C"]);
  });

  const drawing = (rows: string[][], over: object = {}) =>
    normalizeDoc({
      nodes: [{ id: "c", x: 0, y: 0, kind: "connector", name: "C1", ...over }],
      tables: [{ id: "t", node: "c", x: 0, y: 0, kind: "table", head: ["Cavity", "Color"], rows }],
    });

  it("has a place of its own for every cavity, however many", () => {
    for (const { id } of FACE_LAYOUTS)
      for (const n of [1, 2, 3, 4, 6, 16, 23, 35, 37]) {
        const spots = faceSpots(id, n);
        expect(spots, `${id} ${n}`).toHaveLength(n);
        for (let a = 0; a < n; a++)
          for (let b = a + 1; b < n; b++)
            expect(
              Math.hypot(spots[a]!.x - spots[b]!.x, spots[a]!.y - spots[b]!.y),
              `${id} ${n}`,
            ).toBeGreaterThan(14);
      }
  });

  it("takes numbers and colours from the cavity table", () => {
    const doc = drawing([
      ["A", "red/blue"],
      ["B", ""],
    ]);
    const cavities = cavitiesOf(doc.tables[0]!);
    expect(cavities.map((c) => c.label)).toEqual(["A", "B"]);
    expect(cavities.map((c) => c.colors.length)).toEqual([2, 0]);
  });

  it("goes by the arrangement chosen, and guesses without one", () => {
    const rows = Array.from({ length: 16 }, (_, i) => [String(i + 1), ""]);
    const layout = (over: object): string => {
      const doc = drawing(rows, over);
      return faceOf(doc, doc.nodes[0]!)!.layout;
    };
    expect(layout({ style: "round-plastic" })).toBe("round");
    expect(layout({})).toBe("double");
    expect(layout({ face: "row", showFace: true })).toBe("row");
    expect(layout({ face: "nonsense" })).toBe("double");
  });

  it("is kept in the file, and is not there for a connector with no table", () => {
    const doc = drawing([["1", ""]], { face: "round", showFace: true });
    expect(normalizeDoc(JSON.parse(JSON.stringify(doc))).nodes[0]).toMatchObject({
      face: "round",
      showFace: true,
    });
    const bare = normalizeDoc({ nodes: [{ id: "c", x: 0, y: 0, kind: "connector", name: "C1" }] });
    expect(faceOf(bare, bare.nodes[0]!)).toBeNull();
  });
});
