import { coverLayers, coverThrough, drawCover } from "@/render/covers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { normalizeDoc } from "@/core/doc";
import { Store } from "@/core/store";
import { t } from "@/i18n";
import { setDrawingTheme } from "@/render/palette";
import { Renderer } from "@/render/renderer";

/** As much of an SVG element as the renderer touches. */
class FakeElement {
  children: FakeElement[] = [];
  parentNode: FakeElement | null = null;
  textContent = "";
  readonly attrs = new Map<string, string>();

  constructor(readonly tag: string) {}

  get lastChild(): FakeElement | null {
    return this.children.at(-1) ?? null;
  }
  get firstElementChild(): FakeElement | null {
    return this.children[0] ?? null;
  }
  get nextElementSibling(): FakeElement | null {
    const row = this.parentNode?.children ?? [];
    return row[row.indexOf(this) + 1] ?? null;
  }
  setAttribute(name: string, value: string): void {
    this.attrs.set(name, value);
  }
  appendChild(child: FakeElement): FakeElement {
    return this.insertBefore(child, null);
  }
  insertBefore(child: FakeElement, before: FakeElement | null): FakeElement {
    child.remove();
    const at = before ? this.children.indexOf(before) : this.children.length;
    this.children.splice(at, 0, child);
    child.parentNode = this;
    return child;
  }
  remove(): void {
    if (!this.parentNode) return;
    this.parentNode.children = this.parentNode.children.filter((c) => c !== this);
    this.parentNode = null;
  }
  replaceChildren(...next: FakeElement[]): void {
    for (const child of [...this.children]) child.remove();
    for (const child of next) this.appendChild(child);
  }
  querySelector(): null {
    return null;
  }
  getBoundingClientRect(): {
    x: number;
    y: number;
    left: number;
    top: number;
    width: number;
    height: number;
  } {
    return { x: 0, y: 0, left: 0, top: 0, width: 800, height: 600 };
  }
  get innerHTML(): string {
    return this.children.map((c) => c.outerHTML).join("");
  }
  get outerHTML(): string {
    const attrs = [...this.attrs].map(([k, v]) => ` ${k}="${v}"`).join("");
    return `<${this.tag}${attrs}>${this.textContent}${this.innerHTML}</${this.tag}>`;
  }
}

const sheet = () => {
  const store = new Store();
  store.load(
    normalizeDoc({
      nodes: [
        { id: "a", x: 0, y: 0, kind: "connector", name: "A" },
        { id: "b", x: 200, y: 0, kind: "connector", name: "B" },
      ],
      segments: [{ id: "s", a: "a", b: "b", len: "100 mm" }],
      tables: [
        { id: "ta", node: "a", x: 0, y: 60, kind: "table", head: ["Cavity", "To"], rows: [["1", "B.1"]] },
        { id: "tb", node: "b", x: 200, y: 60, kind: "table", head: ["Cavity", "To"], rows: [["1", "A.1"]] },
      ],
    }),
  );
  const world = new FakeElement("g");
  const zoomLabel = new FakeElement("div");
  const renderer = new Renderer({
    store,
    t,
    svg: new FakeElement("svg") as unknown as SVGSVGElement,
    world: world as unknown as SVGGElement,
    zoomLabel: zoomLabel as unknown as HTMLElement,
  });
  renderer.redrawNow();
  return { store, world, zoomLabel, renderer };
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("requestAnimationFrame", (fn: () => void) => setTimeout(fn, 16));
  vi.stubGlobal("cancelAnimationFrame", (id: ReturnType<typeof setTimeout>) => clearTimeout(id));
  vi.stubGlobal("document", {
    createElementNS: (_ns: string, tag: string) => new FakeElement(tag),
    createElement: () => ({ getContext: () => null }),
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("moving the view", () => {
  it("moves what is drawn instead of drawing it again", () => {
    const { store, world, zoomLabel, renderer } = sheet();
    const before = [...world.children];
    store.setView({ k: 0.5, x: 30, y: 40 });
    renderer.requestRedraw("view");
    vi.advanceTimersByTime(500);
    expect(world.attrs.get("transform")).toBe("translate(30,40) scale(0.5)");
    expect(zoomLabel.textContent).toContain("50");
    expect(world.children).toEqual(before);
    expect(world.children.every((child, i) => child === before[i])).toBe(true);
  });

  it("still draws everything when a change arrives in the same frame", () => {
    for (const reasons of [
      ["view", undefined],
      [undefined, "view"],
    ] as const) {
      const { store, world, renderer } = sheet();
      store.edit((doc) => {
        doc.nodes[0]!.name = "RENAMED";
      }, "rename");
      for (const reason of reasons) renderer.requestRedraw(reason);
      vi.advanceTimersByTime(20);
      expect(world.innerHTML).toContain("RENAMED");
    }
  });

  it("draws a selection again once the view has come to rest", () => {
    const { store, world, renderer } = sheet();
    store.select({ type: "node", id: "a" });
    renderer.redrawNow();
    const before = world.children[0];
    renderer.requestRedraw("view");
    vi.advanceTimersByTime(20);
    expect(world.children[0]).toBe(before);
    vi.advanceTimersByTime(500);
    expect(world.children[0]).not.toBe(before);
  });
});

describe("keeping tables between draws", () => {
  const tables = (world: FakeElement): FakeElement[] => world.children[1]!.children;

  it("draws again only the table that changed", () => {
    const { store, world, renderer } = sheet();
    const [a, b] = tables(world);
    store.edit((doc) => {
      doc.tables[0]!.x += 40;
    }, "move");
    renderer.redrawNow();
    expect(tables(world)[0]).not.toBe(a);
    expect(tables(world)[1]).toBe(b);
  });

  it("leaves the others where they are, rather than putting them back", () => {
    const { store, world, renderer } = sheet();
    const b = tables(world)[1]!;
    const remove = vi.spyOn(b, "remove");
    store.edit((doc) => {
      doc.tables[0]!.x += 40;
    }, "move");
    renderer.redrawNow();
    expect(tables(world)[1]).toBe(b);
    expect(remove).not.toHaveBeenCalled();
  });

  it("follows the order of the document, and drops what was deleted", () => {
    const { store, world, renderer } = sheet();
    const [a, b] = tables(world);
    store.edit((doc) => void doc.tables.reverse(), "reorder");
    renderer.redrawNow();
    expect(tables(world).map((g) => [a, b].indexOf(g))).toEqual([1, 0]);
    store.edit((doc) => void doc.tables.shift(), "delete");
    renderer.redrawNow();
    expect(tables(world)).toHaveLength(1);
    expect(tables(world)[0]).toBe(a);
  });

  it("changes colour with the theme", () => {
    const { world, renderer } = sheet();
    const light = tables(world)[0]!.outerHTML;
    try {
      setDrawingTheme("dark");
      renderer.redrawNow();
      expect(tables(world)[0]!.outerHTML).not.toBe(light);
    } finally {
      setDrawingTheme("light");
    }
  });

  it("ends up with the drawing a sheet opened from scratch would have", () => {
    const { store, world, renderer } = sheet();
    store.edit((doc) => {
      doc.tables[1]!.rows[0]![1] = "A.9";
      doc.nodes[0]!.name = "Z";
    }, "edit");
    renderer.renderToString();
    const again = new FakeElement("g");
    new Renderer({
      store,
      t,
      svg: new FakeElement("svg") as unknown as SVGSVGElement,
      world: again as unknown as SVGGElement,
    }).redrawNow();
    expect(world.innerHTML).toBe(again.innerHTML);
  });
});

describe("coverings one over another", () => {
  it("show every one, the inner narrower, and a piece at the ends only there", () => {
    const g = new FakeElement("g");
    drawCover({ d: "M0,0 H100" }, coverLayers("braid+shrink+ends"), g as unknown as Element);
    const svg = g.innerHTML;
    const width = Number(/stroke="#4b535d" stroke-width="([\d.]+)"/.exec(svg)?.[1]);
    expect(width).toBeGreaterThan(0);
    expect(width).toBeLessThan(7);
    expect(g.children.at(-1)!.outerHTML).toContain('pathLength="100"');
    expect(coverThrough("braid+ends").map((c) => c.id)).toEqual(["braid"]);
  });
});
