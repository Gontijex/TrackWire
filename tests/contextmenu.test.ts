import { describe, expect, it } from "vitest";
import type { AppContext } from "@/app/context";
import { normalizeDoc } from "@/core/doc";
import { t } from "@/i18n";
import { contextMenuItems } from "@/ui/contextmenu";
import type { MenuItem } from "@/ui/menu";

const app = (): AppContext => {
  const doc = normalizeDoc({
    nodes: [
      { id: "c", x: 0, y: 0, kind: "connector", name: "C1" },
      { id: "j", x: 100, y: 0, kind: "junction", name: "" },
      { id: "e", x: 200, y: 0, kind: "junction", name: "" },
    ],
    segments: [
      { id: "s1", a: "c", b: "j", len: "30 cm", refs: "" },
      { id: "s2", a: "j", b: "e", len: "", refs: "" },
    ],
  });
  return {
    t,
    doc,
    store: { selected: () => [], selection: null, snapEnabled: false, doc },
  } as unknown as AppContext;
};

const labels = (items: MenuItem[]): string[] =>
  items.map((i) => ("label" in i ? i.label : "header" in i ? `#${i.header}` : "—"));

describe("the right-click menu on the sheet", () => {
  it("names what was clicked first, and puts deleting last, after copying", () => {
    const items = contextMenuItems(app(), { type: "node", id: "c" }, { x: 0, y: 0 });
    const list = labels(items);
    expect(list[0]).toBe(`#${t("menu.head.connector")} C1`);
    expect(list.at(-1)).toBe(t("menu.deleteConnector"));
    expect(list.indexOf(t("menu.copy"))).toBeLessThan(list.length - 1);
    const last = items.at(-1);
    expect(last && "danger" in last && last.danger).toBe(true);
  });

  it("keeps the rarer actions of a connector one step away, under More", () => {
    const items = contextMenuItems(app(), { type: "node", id: "c" }, { x: 0, y: 0 });
    const more = items.find((i) => "items" in i && i.label === t("menu.more"));
    expect(more && "items" in more ? labels(more.items) : []).toContain(t("menu.coordinates"));
    expect(labels(items)).not.toContain(t("menu.coordinates"));
  });

  it("offers a branch end the three things it can be, and a node in the bundle none", () => {
    const end = contextMenuItems(app(), { type: "node", id: "e" }, { x: 200, y: 0 });
    const group = end.find((i) => "items" in i && i.label === t("menu.turnInto"));
    expect(group && "items" in group ? group.items.length : 0).toBe(3);
    const middle = contextMenuItems(app(), { type: "node", id: "j" }, { x: 100, y: 0 });
    expect(labels(middle)).not.toContain(t("menu.turnInto"));
  });

  it("starts a branch's menu with its length and offers to branch off from it", () => {
    const list = labels(contextMenuItems(app(), { type: "segment", id: "s1" }, { x: 50, y: 0 }));
    expect(list[0]).toBe(`#${t("menu.head.branchLen", { len: "30 cm" })}`);
    expect(list).toContain(t("menu.branchOff"));
    expect(list.at(-1)).toBe(t("menu.deleteSegment"));
  });
});
