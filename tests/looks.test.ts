import { describe, expect, it } from "vitest";
import { BREAKOUTS, placeBreakout } from "@/core/breakout";
import {
  ART_LIMIT,
  connectNodes,
  createJunction,
  emptyDoc,
  nodeDegree,
  normalizeDoc,
  splitSegment,
  deleteEntity,
} from "@/core/doc";
import { visibleConnectorSymbols } from "@/render/connectors";
import { COVERS, coverLayers, toggleCover } from "@/render/covers";
import { CONNECTOR_FINISHES, JUNCTION_FINISHES, SPLICE_FINISHES } from "@/render/finishes";
import "@/render/shapes";
import { en } from "@/i18n/en";

const picture = (over: object = {}): object => ({
  id: "a1",
  name: "plug",
  src: "data:image/svg+xml;base64,PHN2Zy8+",
  w: 100,
  h: 50,
  size: 46,
  turn: 0,
  ...over,
});

describe("looks in the file", () => {
  it("keeps finishes, coverings and size through a save", () => {
    const doc = normalizeDoc({
      nodes: [
        { id: "a", x: 0, y: 0, kind: "connector", name: "A", style: "sealed", finish: "boot" },
        { id: "b", x: 100, y: 0 },
      ],
      segments: [{ id: "s", a: "a", b: "b", cover: "braid" }],
      symbolScale: 1.6,
    });
    const again = normalizeDoc(JSON.parse(JSON.stringify(doc)));
    expect(again.nodes[0]).toMatchObject({ style: "sealed", finish: "boot" });
    expect(again.segments[0]!.cover).toBe("braid");
    expect(again.symbolScale).toBe(1.6);
  });

  it("adds nothing to a drawing that says nothing about them", () => {
    const doc = normalizeDoc({ nodes: [{ id: "a", x: 0, y: 0 }] });
    for (const key of ["finish", "cover", "art", "symbolScale"])
      expect(JSON.stringify(doc)).not.toContain(`"${key}"`);
  });

  it("keeps the covering on both halves of a branch that is split", () => {
    const doc = emptyDoc();
    const a = createJunction(doc, 0, 0);
    const b = createJunction(doc, 200, 0);
    const seg = connectNodes(doc, a.id, b.id)!;
    seg.cover = "loom";
    splitSegment(doc, seg, 0.5);
    expect(doc.segments.map((s) => s.cover)).toEqual(["loom", "loom"]);
  });
});

describe("pictures in the file", () => {
  const kept = (over: object): number => normalizeDoc({ art: [picture(over)] }).art?.length ?? 0;

  it("keeps one held in the file", () => {
    expect(kept({})).toBe(1);
    expect(normalizeDoc({ art: [picture(), picture()] }).art).toHaveLength(1);
  });

  it("refuses an address, a page, and anything too heavy", () => {
    expect(kept({ src: "https://example.com/a.svg" })).toBe(0);
    expect(kept({ src: "javascript:alert(1)" })).toBe(0);
    expect(kept({ src: "data:text/html;base64,PHN2Zy8+" })).toBe(0);
    expect(kept({ src: 'data:image/png;base64,AA" onload="x' })).toBe(0);
    expect(kept({ src: "data:image/png;base64," + "A".repeat(ART_LIMIT) })).toBe(0);
  });

  it("puts size and turn within bounds, and refuses a picture with no size", () => {
    expect(normalizeDoc({ art: [picture({ size: 9999, turn: -1 })] }).art![0]).toMatchObject({
      size: 160,
      turn: 3,
    });
    expect(kept({ w: 0 })).toBe(0);
  });
});

describe("breakouts", () => {
  it("makes one way in and as many out as it says", () => {
    for (const breakout of BREAKOUTS) {
      const doc = emptyDoc();
      const node = placeBreakout(doc, breakout, { x: 0, y: 0 }, true);
      expect(nodeDegree(doc, node.id)).toBe(breakout.out.length + 1);
      expect(node.finish).toBe("moulded");
    }
  });

  it("carries on from a branch end, away from the branch and in its covering", () => {
    const doc = emptyDoc();
    const a = createJunction(doc, 0, 0);
    const end = createJunction(doc, 0, 300);
    connectNodes(doc, a.id, end.id)!.cover = "shrink";
    const node = placeBreakout(doc, BREAKOUTS[0]!, { x: 999, y: 999 }, true, end.id);
    expect(node.id).toBe(end.id);
    expect(nodeDegree(doc, end.id)).toBe(3);
    const tips = doc.nodes.slice(2);
    expect(tips.every((n) => n.y > 300)).toBe(true);
    expect(doc.segments.every((s) => s.cover === "shrink")).toBe(true);
  });
});

it("has a name for everything the gallery offers", () => {
  const keys = [
    ...visibleConnectorSymbols(),
    ...CONNECTOR_FINISHES,
    ...JUNCTION_FINISHES,
    ...SPLICE_FINISHES,
    ...COVERS,
    ...BREAKOUTS,
  ].map((entry) => entry.labelKey);
  expect(keys.filter((key) => !(key in en))).toEqual([]);
});

describe("coverings one over another", () => {
  it("are laid in the order they go on, and come off without disturbing the rest", () => {
    const braid = toggleCover(undefined, "braid");
    const both = toggleCover(braid, "shrink");
    expect(both).toBe("braid+shrink");
    expect(toggleCover("shrink", "braid")).toBe("braid+shrink");
    expect(toggleCover(both, "braid")).toBe("shrink");
    expect(toggleCover("shrink", "shrink")).toBeUndefined();
  });

  it("pass over a name a newer version may have written", () => {
    expect(coverLayers("braid+kevlar+loom").map((c) => c.id)).toEqual(["braid", "loom"]);
  });
});

describe("walls, grommets and zones", () => {
  it("keep only kinds and sizes that can be drawn, each id once", () => {
    const doc = normalizeDoc({
      areas: [
        { id: "w", kind: "wall", x: 0, y: 0, w: 900, h: 40, label: "FIREWALL", color: "#123" },
        { id: "w", kind: "zone", x: 0, y: 0, w: 10, h: 10, label: "again" },
        { id: "g", kind: "grommet", x: 5, y: 5, w: 2, h: 2, label: "G", color: "url(#x)" },
        { id: "z", kind: "cloud", x: 0, y: 0, w: 10, h: 10, label: "" },
        { id: "n", kind: "zone", x: "a", y: 0, w: 10, h: 10 },
      ],
    });
    expect(doc.areas!.map((a) => [a.id, a.kind, a.w, a.color])).toEqual([
      ["w", "wall", 900, "#123"],
      ["g", "grommet", 10, undefined],
    ]);
  });

  it("go when deleted, and leave no empty list behind", () => {
    const doc = normalizeDoc({
      areas: [{ id: "g", kind: "grommet", x: 0, y: 0, w: 120, h: 120, label: "" }],
    });
    deleteEntity(doc, "area", "g");
    expect("areas" in doc).toBe(false);
  });
});
