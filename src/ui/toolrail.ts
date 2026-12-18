/**
 * The tools of the sheet, down its left edge, each one click away and each
 * saying what it is: pick a tool, click on the drawing, and it happens there.
 *
 * Drawing a branch is the store's own tool; the others are placed with one
 * click and then hand back to selecting, except the eraser, which keeps
 * erasing until it is put down, since one deletes things in runs.
 */
import type { AppContext } from "@/app/context";
import { snapTo } from "@/core/geometry";
import { uid } from "@/core/ids";
import { findInline } from "@/core/doc";
import type { Area, EntityType, Selection } from "@/core/types";
import { onLocaleChange, t } from "@/i18n";
import { newArea } from "@/render/areas";
import { sheetActions } from "./contextmenu";
import { setTip } from "./tooltip";

export type RailTool =
  "select" | "branch" | "connector" | "splice" | "label" | "wall" | "grommet" | "zone" | "erase";

interface ToolDef {
  id: RailTool;
  key?: string;
  /** SVG body on a 24 × 24 box, drawn with the current colour. */
  icon: string;
}

const GROUPS: ToolDef[][] = [
  [
    { id: "select", key: "Esc", icon: '<path d="M6 3l12 9-5.5 1.2L15 20l-2.6 1-2.4-6.4L6 18z"/>' },
    {
      id: "branch",
      key: "B",
      icon: '<path d="M3 19l7-7h11M10 12l4-8"/><circle cx="3" cy="19" r="1.6"/><circle cx="21" cy="12" r="1.6"/><circle cx="14" cy="4" r="1.6"/>',
    },
  ],
  [
    {
      id: "connector",
      key: "C",
      icon: '<rect x="7" y="3" width="10" height="15" rx="2"/><path d="M10 7v3M14 7v3M12 18v4"/>',
    },
    {
      id: "splice",
      key: "E",
      icon: '<path d="M2 12h7M15 12h7"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/>',
    },
    { id: "label", key: "T", icon: '<path d="M3 12l5-6h13v12H8z"/><circle cx="8.5" cy="12" r="1.2"/>' },
  ],
  [
    { id: "wall", icon: '<path d="M2 9h20M2 15h20M5 9l-3 6M10 9l-3 6M15 9l-3 6M20 9l-3 6"/>' },
    { id: "grommet", icon: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.2"/>' },
    { id: "zone", icon: '<rect x="3" y="5" width="18" height="14" rx="2" stroke-dasharray="3 2.4"/>' },
  ],
  [{ id: "erase", icon: '<path d="M15 4l6 6-9 9H7l-4-4z"/><path d="M9 8l6 6M11 20h10"/>' }],
];

const PLACED = new Set<RailTool>(["connector", "splice", "label", "wall", "grommet", "zone", "erase"]);
const PICKABLE = new Set<EntityType>(["node", "segment", "inline", "area", "table"]);

/** What a click landed on, read off the drawing. */
function targetOf(el: EventTarget | null): Selection | null {
  const hit = el instanceof Element ? el.closest("[data-ent]") : null;
  const type = hit?.getAttribute("data-ent") as EntityType | null;
  const id = hit?.getAttribute("data-id");
  return type && id && PICKABLE.has(type) ? { type, id } : null;
}

let current: RailTool = "select";
let paint: () => void = () => {};

/** The tool in hand. */
export function railTool(): RailTool {
  return current;
}

export function mountToolRail(app: AppContext, canvas: HTMLElement, hint: HTMLElement): () => void {
  const { store } = app;
  const rail = document.createElement("div");
  rail.className = "toolrail";
  rail.setAttribute("role", "toolbar");
  rail.setAttribute("aria-orientation", "vertical");
  canvas.append(rail);

  const buttons = new Map<RailTool, HTMLButtonElement>();

  const build = (): void => {
    rail.replaceChildren();
    buttons.clear();
    rail.setAttribute("aria-label", t("rail.aria"));
    GROUPS.forEach((group, index) => {
      if (index) {
        const sep = document.createElement("div");
        sep.className = "toolrail__sep";
        rail.append(sep);
      }
      for (const tool of group) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "toolrail__btn" + (tool.id === "erase" ? " toolrail__btn--erase" : "");
        button.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${tool.icon}</svg><span>${t(`rail.${tool.id}`)}</span>`;
        setTip(button, t(`rail.${tool.id}.tip`) + (tool.key ? ` (${tool.key})` : ""));
        button.dataset["tipSide"] = "right";
        button.addEventListener("click", () => use(tool.id));
        buttons.set(tool.id, button);
        rail.append(button);
      }
    });
    paint();
  };

  paint = (): void => {
    for (const [id, button] of buttons) button.setAttribute("aria-pressed", String(id === current));
    canvas.classList.toggle("is-placing", PLACED.has(current));
    canvas.classList.toggle("is-erasing", current === "erase");
    if (current === "select") hint.textContent = t("hint.select");
    else if (current === "branch") hint.textContent = t("hint.branch");
    else hint.textContent = t(`rail.${current}.hint`);
  };

  const use = (tool: RailTool): void => {
    current = tool;
    if (tool === "branch") store.setTool("branch");
    else if (store.tool === "branch") store.setTool("select");
    paint();
  };

  /** Back to the arrow once a thing has been put down. */
  const done = (): void => {
    if (current !== "erase") use("select");
  };

  const putArea = (kind: Area["kind"], world: { x: number; y: number }): void => {
    const id = uid("ar");
    const at = { x: snapTo(world.x, store.snapEnabled), y: snapTo(world.y, store.snapEnabled) };
    store.edit((d) => {
      d.areas = [...(d.areas ?? []), newArea(kind, at, id, t(`area.${kind}.label`))];
    }, "area");
    store.select({ type: "area", id });
  };

  // Ahead of the sheet's own handling: while a placing tool is in hand, a
  // click on the drawing is that tool's, not a selection or a drag.
  const onDown = (ev: PointerEvent): void => {
    if (!PLACED.has(current) || ev.button !== 0) return;
    if (!(ev.target instanceof Element) || !ev.target.closest("svg") || rail.contains(ev.target)) return;
    ev.preventDefault();
    ev.stopPropagation();
    const world = app.renderer.screenToWorld(ev);
    const target = targetOf(ev.target);
    // a label sitting on a branch stands for that branch, except to the eraser
    const inline = target?.type === "inline" ? findInline(app.doc, target.id) : undefined;
    // only the harness itself is built on: a zone, a wall or a table under the
    // click is the empty sheet to a placing tool
    const under: Selection | null = inline
      ? { type: "segment", id: inline.seg }
      : target && (target.type === "node" || target.type === "segment")
        ? target
        : null;
    switch (current) {
      case "connector":
        done();
        void sheetActions.connectorAt(app, under, world);
        return;
      case "splice":
        done();
        void sheetActions.spliceAt(app, under, world);
        return;
      case "label":
        if (sheetActions.labelAt(app, under, world)) done();
        else app.toast.show(t("rail.label.miss"));
        return;
      case "wall":
      case "grommet":
      case "zone":
        putArea(current, world);
        done();
        return;
      case "erase":
        if (!sheetActions.erase(app, target)) app.toast.show(t("rail.erase.miss"));
        return;
      default:
    }
  };

  // the right button and Esc put a placing tool down, as they end a branch
  const onMenu = (ev: MouseEvent): void => {
    if (!PLACED.has(current)) return;
    ev.preventDefault();
    ev.stopPropagation();
    use("select");
  };
  const onKey = (ev: KeyboardEvent): void => {
    if (ev.key === "Escape" && PLACED.has(current)) use("select");
  };

  const offTool = store.on("tool", ({ tool }) => {
    if (tool === "branch" && current !== "branch") current = "branch";
    else if (tool === "select" && current === "branch") current = "select";
    paint();
  });
  const offLocale = onLocaleChange(build);

  const commands = (
    [
      ["tool.select", "select", undefined],
      ["tool.connector", "connector", "C"],
      ["tool.splice", "splice", "E"],
      ["tool.label", "label", "T"],
      ["tool.wall", "wall", undefined],
      ["tool.grommet", "grommet", undefined],
      ["tool.zone", "zone", undefined],
      ["tool.erase", "erase", undefined],
    ] as const
  ).map(([id, tool, shortcut]) =>
    app.commands.register({
      id,
      titleKey: `cmd.rail.${tool}`,
      ...(shortcut ? { shortcut } : {}),
      run: () => use(tool),
    }),
  );

  canvas.addEventListener("pointerdown", onDown, true);
  canvas.addEventListener("contextmenu", onMenu, true);
  window.addEventListener("keydown", onKey);
  build();

  return () => {
    canvas.removeEventListener("pointerdown", onDown, true);
    canvas.removeEventListener("contextmenu", onMenu, true);
    window.removeEventListener("keydown", onKey);
    offTool();
    offLocale();
    for (const off of commands) off();
    rail.remove();
    current = "select";
    paint = () => {};
  };
}
