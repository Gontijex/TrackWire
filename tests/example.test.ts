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

describe("the Golf example, checked", () => {
  it("passes the check with nothing to review", async () => {
    const { validateDoc } = await import("@/core/validate");
    const { en } = await import("@/i18n/en");
    const raw: unknown = JSON.parse(readFileSync("docs/examples/golf-mk3-vr6.json", "utf8"));
    const t = (key: string, params: Record<string, string | number> = {}): string =>
      ((en as Record<string, string>)[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) =>
        String(params[k] ?? ""),
      );
    const issues = validateDoc(normalizeDoc(raw), t);
    expect(issues.map((i) => (i as { message?: string }).message ?? i)).toEqual([]);
  });
});
