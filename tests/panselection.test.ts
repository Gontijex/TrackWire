import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RendererApi } from "@/app/context";
import { normalizeDoc } from "@/core/doc";
import { Store } from "@/core/store";
import { t } from "@/i18n";
import { attachInteraction } from "@/ui/interaction";

/** The listeners the sheet puts on, which a test fires by hand. */
const target = () => {
  const listeners = new Map<string, (ev: unknown) => void>();
  return {
    listeners,
    addEventListener: (type: string, fn: (ev: unknown) => void) => void listeners.set(type, fn),
    removeEventListener: (type: string) => void listeners.delete(type),
    setPointerCapture: () => undefined,
    releasePointerCapture: () => undefined,
    hasPointerCapture: () => false,
    classList: { toggle: () => false },
  };
};

const sheet = () => {
  const store = new Store();
  store.load(normalizeDoc({ nodes: [{ id: "a", x: 0, y: 0, kind: "connector", name: "A" }] }));
  store.select({ type: "node", id: "a" });
  const svg = target();
  attachInteraction({
    store,
    renderer: {
      screenToWorld: () => ({ x: 0, y: 0 }),
      requestRedraw: () => undefined,
    } as unknown as RendererApi,
    svg: svg as unknown as SVGSVGElement,
    hint: {} as HTMLElement,
    t,
    onContextMenu: () => undefined,
  });
  const fire = (type: string, x: number, button = 0): void =>
    svg.listeners.get(type)?.({
      pointerId: 1,
      button,
      clientX: x,
      clientY: 0,
      timeStamp: 1000,
      target: null,
      preventDefault: () => undefined,
    });
  return { store, fire };
};

beforeEach(() => {
  vi.stubGlobal("window", target());
  vi.stubGlobal("document", { ...target(), activeElement: null, body: null });
  vi.stubGlobal("Element", class {});
  vi.stubGlobal("HTMLElement", class {});
});
afterEach(() => vi.unstubAllGlobals());

describe("the selection and empty paper", () => {
  it("stays while the sheet is dragged", () => {
    const { store, fire } = sheet();
    const x = store.view.x;
    fire("pointerdown", 100);
    fire("pointermove", 180);
    fire("pointerup", 180);
    expect(store.view.x).toBe(x + 80);
    expect(store.selection).toEqual({ type: "node", id: "a" });
  });

  it("stays when the drag ends where it began", () => {
    const { store, fire } = sheet();
    for (const [type, x] of [
      ["pointerdown", 100],
      ["pointermove", 180],
      ["pointermove", 100],
      ["pointerup", 100],
    ] as const)
      fire(type, x);
    expect(store.selection).not.toBeNull();
  });

  it("goes with a click, even one by an unsteady hand", () => {
    const { store, fire } = sheet();
    fire("pointerdown", 100);
    fire("pointermove", 101);
    fire("pointerup", 101);
    expect(store.selection).toBeNull();
  });

  it("stays with the middle button and when the gesture is cancelled", () => {
    const { store, fire } = sheet();
    fire("pointerdown", 100, 1);
    fire("pointerup", 100, 1);
    expect(store.selection).not.toBeNull();
    fire("pointerdown", 300);
    fire("pointercancel", 300);
    expect(store.selection).not.toBeNull();
  });
});
