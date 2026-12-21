import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { normalizeDoc } from "@/core/doc";

describe("the Golf MK3 VR6 example", () => {
  it("opens whole: nothing it holds is dropped on the way in", () => {
    const raw = JSON.parse(readFileSync("docs/examples/golf-mk3-vr6.json", "utf8")) as {
      nodes: unknown[];
      segments: unknown[];
      tables: unknown[];
      areas: unknown[];
    };
    const doc = normalizeDoc(raw);
    expect(doc.nodes.length).toBe(raw.nodes.length);
    expect(doc.segments.length).toBe(raw.segments.length);
    expect(doc.tables.length).toBe(raw.tables.length);
    expect(doc.areas?.length).toBe(raw.areas.length);
  });
});
