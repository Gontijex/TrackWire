import type { AppContext } from "@/app/context";
import { BREAKOUTS, placeBreakout } from "@/core/breakout";
import { namesATermination } from "@/core/catalog";
import {
  ART_LIMIT,
  createJunction,
  emptyDoc,
  findNode,
  findSegment,
  findTable,
  isTerminalNode,
  nextName,
  nodeDegree,
  nodeForTable,
  SYMBOL_SCALE,
  tableForNode,
} from "@/core/doc";
import { PART_GROUPS, PARTS, partOf, type Part, type PartGroup } from "@/core/parts";
import { ECU_PINOUTS, ecuPinout, sensorPinoutsFor } from "@/core/pinouts";
import { tableColumns } from "@/core/doc";
import { cavityTableFor } from "@/core/factories";
import { snapTo } from "@/core/geometry";
import { uid } from "@/core/ids";
import { AREA_KINDS, deleteEntity, findArea } from "@/core/doc";
import { newArea } from "@/render/areas";
import { BOX_LIMITS } from "@/core/doc";
import { shieldTogether, unshield } from "@/core/shield";
import type { Artwork, HarnessDoc, HNode, Table, BoxSize, Area } from "@/core/types";
import { drawJunctionBoot } from "@/render/boot";
import { type ConnectorSymbol, connectorSymbol, visibleConnectorSymbols } from "@/render/connectors";
import { COVER_PAIRS, COVERS, coverLayers, coverOutline, drawCover, toggleCover } from "@/render/covers";
import {
  CONNECTOR_FINISHES,
  drawConnectorFinish,
  drawJunctionFinish,
  drawSpliceFinish,
  elbowOf,
  JUNCTION_FINISHES,
  SPLICE_FINISHES,
} from "@/render/finishes";
import { cavitiesOf, drawFace, FACE_LAYOUTS, faceOf } from "@/render/faces";
import { palette } from "@/render/palette";
import { artStyle, artSymbol, symbolOf } from "@/render/shapes";
import { el, SVGNS } from "@/render/svg";
import { placeTable, tellPlacedFar, viewCenter } from "./insert";
import { isPanelOpen, openPanel, refreshPanels } from "./panel";

/**
 * The gallery: how the thing selected is drawn, chosen by looking.
 *
 * A panel and not a menu, because the choice is made by comparing: it stays
 * open while one thing after another is picked on the sheet, and what it offers
 * follows the selection.
 */
const PANEL_ID = "looks";

/* ---------------- small pictures ---------------- */

type Draw = (g: SVGGElement) => void;

function picture(draw: Draw, view: string): SVGSVGElement {
  const svg = document.createElementNS(SVGNS, "svg");
  svg.setAttribute("viewBox", view);
  svg.setAttribute("aria-hidden", "true");
  draw(el("g", {}, svg));
  return svg;
}

const tube = (g: SVGGElement, d: string, cover?: string): void => {
  const shape = { d, fill: "none", "stroke-linecap": "butt" };
  el(
    "path",
    { ...shape, stroke: palette().bundleOuter, "stroke-width": coverOutline(coverLayers(cover), 9) },
    g,
  );
  drawCover(shape, coverLayers(cover), g);
};

/** Symbols differ twofold in length, so each is shown at the scale that fits it. */
const symbolView = (symbol: ConnectorSymbol | undefined): string => {
  const length = Math.max((symbol?.tip ?? 40) + 26, 66, (symbol?.half ?? 0) * 4 + 8);
  return `${-length + 22} ${-length / 4} ${length} ${length / 2}`;
};

const bare = (over: Partial<HNode>): HNode => ({
  id: "n",
  x: 0,
  y: 0,
  kind: "connector",
  name: "",
  style: "plug",
  refs: "",
  ...over,
});

/** A breakout on a drawing of its own, for the pictures of them. */
function sampleBreakout(index: number, finish: string | undefined): { doc: HarnessDoc; node: HNode } {
  const doc = emptyDoc();
  const node = placeBreakout(doc, BREAKOUTS[index]!, { x: 0, y: 0 }, false);
  if (finish) node.finish = finish;
  else delete node.finish;
  return { doc, node };
}

function breakoutPicture(index: number, finish: string | undefined): SVGSVGElement {
  return picture((g) => {
    const { doc, node } = sampleBreakout(index, finish);
    for (const seg of doc.segments) {
      const tip = findNode(doc, seg.b)!;
      tube(g, `M${node.x},${node.y} L${tip.x},${tip.y}`);
    }
    if (!drawJunctionFinish(doc, node, g)) drawJunctionBoot(doc, node, g);
  }, "-64 -32 128 64");
}

/* ---------------- parts of the panel ---------------- */

interface Tile {
  label: string;
  on: boolean;
  picture: SVGSVGElement;
  pick: () => void;
}

/** Shelves opened or closed by hand, kept while the gallery follows the selection. */
const shelves = new Map<string, boolean>();

/** A titled part of the gallery that folds. One whose pick is inside is born open. */
function shelf(host: HTMLElement, key: string, title: string, open: boolean): HTMLElement {
  const details = document.createElement("details");
  details.className = "looks__shelf";
  details.open = shelves.get(key) ?? open;
  const summary = document.createElement("summary");
  summary.className = "looks__title";
  summary.textContent = title;
  summary.addEventListener("click", () => shelves.set(key, !details.open));
  details.append(summary);
  host.append(details);
  return details;
}

function section(host: HTMLElement, title: string, tiles: Tile[], open = true): void {
  const inside = shelf(host, title, title, open || tiles.some((tile) => tile.on));
  const grid = document.createElement("div");
  grid.className = "looks__grid";
  for (const tile of tiles) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "looks__tile";
    button.setAttribute("aria-pressed", String(tile.on));
    const label = document.createElement("span");
    label.textContent = tile.label;
    button.append(tile.picture, label);
    button.addEventListener("click", tile.pick);
    grid.append(button);
  }
  inside.append(grid);
}

function note(host: HTMLElement, text: string): void {
  const p = document.createElement("p");
  p.className = "muted small";
  p.textContent = text;
  host.append(p);
}

function action(label: string, run: () => void): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn btn--small";
  button.textContent = label;
  button.addEventListener("click", run);
  return button;
}

/* ---------------- what is offered for each kind of thing ---------------- */

/** Writes on the node selected now, not on the copy the panel was drawn from. */
const editNode = (app: AppContext, id: string, change: (node: HNode, doc: HarnessDoc) => void): void => {
  app.store.edit((doc) => {
    const node = findNode(doc, id);
    if (node) change(node, doc);
  }, "looks");
};

function finishTiles(
  app: AppContext,
  node: HNode,
  offered: readonly { id: string; labelKey: string }[],
  none: string,
  show: (finish: string | undefined) => SVGSVGElement,
): Tile[] {
  const worn = node.bootOff ? undefined : node.finish;
  const known = offered.some((f) => f.id === worn);
  const tile = (id: string | undefined, labelKey: string): Tile => ({
    label: app.t(labelKey),
    on: id ? worn === id : !known,
    picture: show(id),
    pick: () =>
      editNode(app, node.id, (n) => {
        delete n.bootOff;
        if (id) n.finish = id;
        else delete n.finish;
      }),
  });
  return [tile(undefined, none), ...offered.map((f) => tile(f.id, f.labelKey))];
}

/** Which side the face is looked at from; a way of looking, so it is not in the drawing. */
let faceFrom: "wires" | "mouth" = "wires";

/** The face, large enough to crimp by, and how its cavities are arranged. */
function faceSection(app: AppContext, host: HTMLElement, node: HNode): void {
  const { t } = app;
  const face = faceOf(app.doc, node);
  if (!face) return;
  const inside = shelf(host, "face", t("looks.face"), true);
  const svg = document.createElementNS(SVGNS, "svg");
  svg.setAttribute("class", "looks__face");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", t("looks.face"));
  const size = drawFace(el("g", {}, svg), face.layout, face.cavities, faceFrom, face.size);
  svg.setAttribute("viewBox", `${-size.w / 2 - 4} ${-size.h / 2 - 6} ${size.w + 8} ${size.h + 10}`);
  // a two-way would otherwise fill the panel
  svg.style.maxWidth = `${Math.round(size.w * 2.6)}px`;
  inside.append(svg);

  const sides = document.createElement("div");
  sides.className = "stack looks__bar";
  for (const side of ["wires", "mouth"] as const) {
    const button = action(t(`looks.from.${side}`), () => {
      faceFrom = side;
      refreshPanels();
    });
    button.setAttribute("aria-pressed", String(side === faceFrom));
    sides.append(button);
  }
  inside.append(sides);

  const bar = document.createElement("div");
  bar.className = "stack looks__bar";
  for (const layout of FACE_LAYOUTS) {
    const button = action(t(layout.labelKey), () => editNode(app, node.id, (n) => void (n.face = layout.id)));
    button.setAttribute("aria-pressed", String(layout.id === face.layout));
    bar.append(button);
  }
  const show = action(t(node.showFace ? "looks.faceHide" : "looks.faceShow"), () =>
    editNode(app, node.id, (n) => {
      if (n.showFace) delete n.showFace;
      else n.showFace = true;
    }),
  );
  bar.append(show);
  inside.append(bar);
  if (face.size) boxControls(app, inside, node, face.size);
  if (!face.size)
    note(inside, t(partOf(node.style)?.face === face.layout ? "looks.faceKnown" : "looks.faceHint"));
}

/** Boxes as they are sold: picking one sets how many places its face has. */
const BOX_PRESETS: readonly { key: string; size: BoxSize }[] = [
  { key: "relays2", size: { relays: 2, fuses: 0, studs: 0 } },
  { key: "r4f6", size: { relays: 4, fuses: 6, studs: 0 } },
  { key: "r6f6", size: { relays: 6, fuses: 6, studs: 0 } },
  { key: "r8f20", size: { relays: 8, fuses: 20, studs: 0 } },
  { key: "r11f12", size: { relays: 11, fuses: 12, studs: 0 } },
  { key: "f6", size: { relays: 0, fuses: 6, studs: 0 } },
  { key: "f12", size: { relays: 0, fuses: 12, studs: 0 } },
  { key: "bus6", size: { relays: 0, fuses: 0, studs: 6 } },
  { key: "bus8", size: { relays: 0, fuses: 0, studs: 8 } },
  { key: "battery5", size: { relays: 0, fuses: 0, studs: 5 } },
];

/** How many relays, fuses and bolted places the box has: from a list, or counted out. */
function boxControls(app: AppContext, host: HTMLElement, node: HNode, size: BoxSize): void {
  const { t } = app;
  const set = (next: BoxSize): void =>
    editNode(app, node.id, (n) => {
      n.box = { ...next };
      if (n.face && n.face !== "box") delete n.face;
    });
  const presets = document.createElement("div");
  presets.className = "stack looks__bar";
  for (const p of BOX_PRESETS) {
    const b = action(t(`box.${p.key}`), () => set(p.size));
    b.setAttribute(
      "aria-pressed",
      String(p.size.relays === size.relays && p.size.fuses === size.fuses && p.size.studs === size.studs),
    );
    presets.append(b);
  }
  host.append(presets);
  const counts = document.createElement("div");
  counts.className = "looks__counts";
  for (const key of ["relays", "fuses", "studs"] as const) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "number";
    input.min = "0";
    input.max = String(BOX_LIMITS[key]);
    input.value = String(size[key]);
    input.addEventListener("change", () => {
      const v = Math.max(0, Math.min(BOX_LIMITS[key], Math.round(Number(input.value)) || 0));
      set({ ...size, [key]: v });
    });
    label.append(t(`box.${key}`), input);
    counts.append(label);
  }
  host.append(counts);
  note(host, t("box.hint"));
}

/** What the guide says of a part: its codes, its coil time and what each pin is for. */
function partSheet(app: AppContext, host: HTMLElement, node: HNode, part: Part): void {
  const { t } = app;
  const variants = sensorPinoutsFor(part.id);
  const chosen = variants.find((v) => v.id === node.pinout);
  const pins = chosen?.pins ?? part.pins;
  const inside = shelf(host, "pinout", `${t("looks.pinout")}: ${chosen?.name ?? t(part.labelKey)}`, true);
  const facts = [part.codes, part.dwell && `${t("looks.dwell")} ${part.dwell}`].filter(Boolean).join(" · ");
  if (facts && !chosen) note(inside, facts);

  // which real sensor it is: the same drawing has its pins in another order on another car
  if (variants.length) {
    const pick = document.createElement("select");
    pick.className = "looks__select";
    pick.setAttribute("aria-label", t("looks.sensorPinout"));
    const add = (value: string, label: string): void => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      option.selected = value === (chosen?.id ?? "");
      pick.append(option);
    };
    add("", t("looks.sensorPinout.catalog"));
    for (const v of variants) add(v.id, v.name);
    pick.addEventListener("change", () =>
      editNode(app, node.id, (n) => {
        if (pick.value) n.pinout = pick.value;
        else delete n.pinout;
      }),
    );
    inside.append(pick);
  }

  const list = document.createElement("dl");
  list.className = "looks__pins";
  for (const [pin, role] of pins) {
    const term = document.createElement("dt");
    term.textContent = pin;
    const what = document.createElement("dd");
    what.textContent = t(`pin.${role}`);
    list.append(term, what);
  }
  inside.append(list);
  const rows = pins.map(([pin, role]) => [pin, t(`pin.${role}`), ""] as const);
  if (!tableForNode(app.doc, node.id))
    inside.append(action(t("looks.fillTable"), () => void fillTable(app, node.id, rows)));
  else if (chosen) inside.append(action(t("looks.applyPinout"), () => void fillTable(app, node.id, rows)));
  const from = chosen?.source ?? part.from;
  note(inside, from ? t("looks.pinoutFrom", { source: from }) : t("looks.pinoutCommon"));
}

/** The ready pinouts of engine computers, from their makers' manuals. */
function ecuSection(app: AppContext, host: HTMLElement, node: HNode): void {
  const { t } = app;
  const inside = shelf(host, "ecu-pinout", t("looks.ecuPinout"), true);
  const pick = document.createElement("select");
  pick.className = "looks__select";
  pick.setAttribute("aria-label", t("looks.ecuPinout"));
  for (const p of ECU_PINOUTS) {
    const option = document.createElement("option");
    option.value = p.id;
    option.textContent = `${p.brand} ${p.model} · ${p.connector}`;
    pick.append(option);
  }
  const about = document.createElement("p");
  about.className = "muted small";
  const tell = (): void => {
    const p = ecuPinout(pick.value);
    about.textContent = p
      ? [
          t("looks.ecuPinout.count", { n: p.pins.length }),
          p.caveat,
          t("looks.pinoutFrom", { source: p.source }),
        ]
          .filter(Boolean)
          .join(" ")
      : "";
  };
  const notes = document.createElement("ol");
  notes.className = "muted small looks__notes";
  const list = (): void => {
    const p = ecuPinout(pick.value);
    notes.replaceChildren(
      ...(p?.notes ?? []).map((n) => {
        const li = document.createElement("li");
        li.textContent = n;
        return li;
      }),
    );
    notes.hidden = !p?.notes?.length;
    notes.setAttribute("aria-label", t("looks.ecuPinout.notes"));
  };
  pick.addEventListener("change", tell);
  pick.addEventListener("change", list);
  tell();
  list();
  inside.append(
    pick,
    about,
    notes,
    action(t("looks.ecuPinout.apply"), () => {
      const p = ecuPinout(pick.value);
      if (p)
        fillTable(
          app,
          node.id,
          // the maker's wire colour rides along with the function, as a note: it
          // tells the harness apart, it is not the colour the user has to run
          p.pins.map(
            ([pin, func, color]) =>
              [pin, color ? `${func} · ${t("looks.ecuWire", { color })}` : func, ""] as const,
          ),
        );
    }),
  );
  note(inside, t("looks.ecuPinout.keeps"));
}

/**
 * Puts pins in a connector's table, making the table if it has none. A pin
 * already there keeps where it goes and what it carries; it gets the new
 * function; rows for pins the list does not have stay if they are wired, so
 * applying a pinout never cuts a wire.
 */
function fillTable(
  app: AppContext,
  nodeId: string,
  pins: readonly (readonly [string, string, string])[],
): void {
  let made = "";
  let far = false;
  app.store.edit((doc) => {
    const node = findNode(doc, nodeId);
    if (!node) return;
    let table = tableForNode(doc, nodeId);
    if (!table) {
      table = cavityTableFor(app.t, node, doc.wireUnit);
      table.rows = [];
      far = placeTable(app, doc, table);
      made = table.id;
    }
    const head = table.head ?? [];
    const cols = tableColumns(table);
    const pinCol = cols.cavity ?? 0;
    const funcCol = cols.func ?? head.length - 1;
    const old = new Map(table.rows.map((r) => [String(r[pinCol] ?? "").trim(), r]));
    const rows = pins.map(([pin, func, color]) => {
      const row = old.get(pin)?.slice() ?? head.map(() => "");
      old.delete(pin);
      row[pinCol] = pin;
      row[funcCol] = func;
      if (color && cols.color !== undefined && !String(row[cols.color] ?? "").trim()) row[cols.color] = color;
      return row;
    });
    const wired = (r: string[]): boolean =>
      cols.dest !== undefined &&
      !!String(r[cols.dest] ?? "").trim() &&
      String(r[cols.dest]).trim() !== "n.c.";
    for (const row of old.values()) if (wired(row)) rows.push(row);
    table.rows = rows;
  }, "pinout");
  if (far && made) tellPlacedFar(app, made);
}

function partTiles(app: AppContext, group: PartGroup, node: HNode | undefined): Tile[] {
  return PARTS.filter((p) => p.group === group).map((part) => {
    const symbol = connectorSymbol(part.id)!;
    return {
      label: app.t(part.labelKey),
      on: node?.style === part.id,
      picture: picture((g) => {
        tube(g, "M0,0 H30");
        symbol.draw(g, part.pins.length);
      }, symbolView(symbol)),
      pick: () => {
        if (node) editNode(app, node.id, (n) => void (n.style = part.id));
        else placePart(app, part);
      },
    };
  });
}

/** With nothing to dress, a part goes on the sheet as a connector with its table. */
function placePart(app: AppContext, part: Part): void {
  const at = viewCenter(app);
  let id = "";
  app.store.edit((doc) => {
    const node = createJunction(
      doc,
      snapTo(at.x, app.store.snapEnabled),
      snapTo(at.y, app.store.snapEnabled),
    );
    node.kind = "connector";
    node.style = part.id;
    node.name = nextName(doc, "C");
    id = node.id;
  }, "part");
  fillTable(
    app,
    id,
    part.pins.map(([pin, role]) => [pin, app.t(`pin.${role}`), ""] as const),
  );
  app.store.select({ type: "node", id });
  // put down from far away it would be a speck among the rest
  if (app.store.view.k < 0.6) app.renderer.zoomBy(0.8 / app.store.view.k);
  requestAnimationFrame(() => {
    const box = app.renderer.entityBBox({ type: "node", id });
    if (box) app.renderer.centerOn(box);
  });
}

/** On and off, for a thing that may be there or not. */
function toggle(label: string, on: boolean, flip: () => void): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "switch" + (on ? " is-on" : "");
  button.setAttribute("role", "switch");
  button.setAttribute("aria-checked", String(on));
  const track = document.createElement("span");
  track.className = "switch__track";
  const text = document.createElement("span");
  text.textContent = label;
  button.append(track, text);
  button.addEventListener("click", flip);
  return button;
}

const wearsBoot = (node: HNode): boolean =>
  !node.bootOff && CONNECTOR_FINISHES.some((f) => f.id === node.finish);

/** Puts the boot on or leaves it off; off, the drawing still knows which one it was. */
function setBoot(node: HNode, on: boolean): void {
  if (!on) {
    if (node.finish) node.bootOff = true;
    return;
  }
  delete node.bootOff;
  if (!CONNECTOR_FINISHES.some((f) => f.id === node.finish)) node.finish = "boot";
}

/** A boot is optional: a switch for this connector, and one press for all of them. */
function bootSwitch(app: AppContext, host: HTMLElement, node: HNode): void {
  const { t } = app;
  const bar = document.createElement("div");
  bar.className = "stack looks__bar looks__boot";
  const on = wearsBoot(node);
  bar.append(toggle(t("looks.bootOn"), on, () => editNode(app, node.id, (n) => setBoot(n, !on))));
  const all = (wear: boolean) => (): void => {
    app.store.edit((doc) => {
      for (const n of doc.nodes)
        if (n.kind === "connector" && n.style !== "splice" && n.finish) setBoot(n, wear);
    }, "looks-boots");
  };
  bar.append(action(t("looks.bootsOff"), all(false)), action(t("looks.bootsOn"), all(true)));
  host.append(bar);
}

/** Cavities ticked for a cable that has not been made yet, by connector. */
const ticked = new Map<string, Set<string>>();

/** Which of its wires share a shielded cable. */
function shieldSection(app: AppContext, parent: HTMLElement, node: HNode): void {
  const { t } = app;
  const table = tableForNode(app.doc, node.id);
  if (!table) return;
  const groups = table.shields ?? [];
  const host = shelf(parent, "shield", t("looks.shield"), groups.length > 0);
  const change = (fn: (own: Table) => void): void => {
    ticked.delete(node.id);
    app.store.edit((doc) => {
      const own = findTable(doc, table.id);
      if (own) fn(own);
    }, "shield");
  };

  groups.forEach((group, index) => {
    const row = document.createElement("div");
    row.className = "stack looks__bar";
    const what = document.createElement("span");
    what.textContent = t("looks.shieldCable", { n: index + 1, pins: group.join(", ") });
    row.append(
      what,
      action(t("looks.shieldUndo"), () => change((own) => unshield(own, index))),
    );
    host.append(row);
  });

  const taken = new Set(groups.flat());
  const free = cavitiesOf(table).filter((c) => c.label && c.colors.length && !taken.has(c.label));
  if (free.length) {
    const chosen = ticked.get(node.id) ?? new Set<string>();
    const join = action(t("looks.shieldJoin"), () => change((own) => shieldTogether(own, [...chosen])));
    join.disabled = chosen.size < 1;
    const picks = document.createElement("div");
    picks.className = "looks__wires";
    for (const cavity of free) {
      const label = document.createElement("label");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = chosen.has(cavity.label);
      box.addEventListener("change", () => {
        if (box.checked) chosen.add(cavity.label);
        else chosen.delete(cavity.label);
        ticked.set(node.id, chosen);
        join.disabled = chosen.size < 1;
      });
      const chip = document.createElement("i");
      const [base, tracer] = cavity.colors;
      chip.style.background = `linear-gradient(${base} 50%, ${tracer ?? base} 50%)`;
      label.append(box, chip, cavity.label);
      picks.append(label);
    }
    host.append(picks, join);
  }
  note(host, t("looks.shieldHint"));
}

function connectorSection(app: AppContext, host: HTMLElement, node: HNode): void {
  const { t, doc } = app;
  const table = tableForNode(doc, node.id);
  faceSection(app, host, node);
  const part = partOf(node.style);
  if (part) partSheet(app, host, node, part);
  if (node.style === "ecu") ecuSection(app, host, node);

  if (table && (table.housing || namesATermination(table))) note(host, t("looks.fromHousing"));
  else {
    for (const group of PART_GROUPS)
      section(host, t(`partGroup.${group}`), partTiles(app, group, node), false);
    const symbols = visibleConnectorSymbols().filter((s) => s.id !== "splice");
    section(
      host,
      t("looks.shape"),
      symbols.map((symbol) => ({
        label: t(symbol.labelKey),
        on: node.style === symbol.id,
        picture: picture((g) => {
          tube(g, "M0,0 H30");
          symbol.draw(g, table?.rows.length || undefined);
        }, symbolView(symbol)),
        pick: () => editNode(app, node.id, (n) => void (n.style = symbol.id)),
      })),
      !part,
    );
    artSection(app, host, node);
  }

  shieldSection(app, host, node);
  bootSwitch(app, host, node);
  const body = symbolOf(doc, node);
  const across = Math.max(40, (body?.half ?? 20) * 2 + 4);
  const bootView = `${36 - across * 2} ${-across / 2} ${across * 2} ${across}`;
  section(
    host,
    t("looks.boot"),
    finishTiles(app, node, CONNECTOR_FINISHES, "finish.none", (finish) =>
      picture((g) => {
        const sample = bare({ ...node, x: 0, y: 0 });
        delete sample.bootOff;
        if (finish) sample.finish = finish;
        else delete sample.finish;
        const turn = elbowOf(sample);
        tube(g, turn ? `M0,0 V${turn > 0 ? -34 : 34}` : "M0,0 H34");
        symbolOf(doc, sample)?.draw(g, table?.rows.length || undefined);
        drawConnectorFinish(sample, g, -turn);
      }, bootView),
    ),
    !part,
  );
}

function artSection(app: AppContext, parent: HTMLElement, node: HNode): void {
  const { t } = app;
  const own = app.doc.art ?? [];
  const host = shelf(parent, "art", t("looks.own"), own.length > 0);
  const grid = document.createElement("div");
  if (own.length) {
    section(
      grid,
      t("looks.ownInUse"),
      own.map((a) => {
        const symbol = artSymbol(a);
        return {
          label: a.name,
          on: node.style === symbol.id,
          picture: picture((g) => {
            tube(g, "M0,0 H30");
            symbol.draw(g);
          }, symbolView(symbol)),
          pick: () => editNode(app, node.id, (n) => void (n.style = symbol.id)),
        };
      }),
    );
    host.append(grid);
  }
  const bar = document.createElement("div");
  bar.className = "stack looks__bar";
  bar.append(action(t("looks.import"), () => void importArt(app, node.id)));

  const art = app.doc.art?.find((a) => artStyle(a.id) === node.style);
  if (art) {
    const change = (fn: (a: Artwork) => void): void => {
      app.store.edit((doc) => {
        const own = doc.art?.find((a) => a.id === art.id);
        if (own) fn(own);
      }, "looks-art");
    };
    bar.append(
      action(t("looks.turn"), () => change((a) => void (a.turn = (a.turn + 1) % 4))),
      action(t("looks.smaller"), () =>
        change((a) => void (a.size = Math.max(12, Math.round(a.size / 1.15)))),
      ),
      action(t("looks.larger"), () =>
        change((a) => void (a.size = Math.min(160, Math.round(a.size * 1.15)))),
      ),
      action(t("looks.removeArt"), () =>
        app.store.edit((doc) => {
          doc.art = doc.art?.filter((a) => a.id !== art.id);
          if (!doc.art?.length) delete doc.art;
          for (const n of doc.nodes) if (n.style === artStyle(art.id)) n.style = "plug";
        }, "looks-art"),
      ),
    );
  }
  host.append(bar);
  note(host, t("looks.importHint"));
}

/** One size for every connector: a choice about the drawing, not about one of them. */
function sizeControl(app: AppContext, host: HTMLElement): void {
  const field = document.createElement("label");
  field.className = "looks__size";
  const text = document.createElement("span");
  text.textContent = app.t("looks.size");
  const range = document.createElement("input");
  range.type = "range";
  range.min = String(SYMBOL_SCALE.min);
  range.max = String(SYMBOL_SCALE.max);
  range.step = "0.1";
  range.value = String(app.doc.symbolScale ?? 1);
  // on release: each step is one undo, and the panel is rebuilt under the hand
  range.addEventListener("change", () => {
    const value = Number(range.value);
    app.store.edit((doc) => {
      if (value === 1) delete doc.symbolScale;
      else doc.symbolScale = value;
    }, "looks-size");
  });
  field.append(text, range);
  host.append(field);
}

function render(app: AppContext, host: HTMLElement): void {
  const { t, doc, store } = app;
  const picked = store.selection;
  const body = document.createElement("div");
  body.className = "looks";
  host.append(body);
  sizeControl(app, body);

  // picking its cavity table asks about the connector as much as picking it does
  const table = picked?.type === "table" ? findTable(doc, picked.id) : undefined;
  const node =
    picked?.type === "node" ? findNode(doc, picked.id) : table ? nodeForTable(doc, table) : undefined;
  const seg = picked?.type === "segment" ? findSegment(doc, picked.id) : undefined;
  const area = picked?.type === "area" ? findArea(doc, picked.id) : undefined;
  if (area) {
    areaSection(app, body, area);
    return;
  }

  if (node?.kind === "connector" && node.style !== "splice") connectorSection(app, body, node);
  else if (node?.kind === "connector") {
    section(
      body,
      t("looks.splice"),
      finishTiles(app, node, SPLICE_FINISHES, "finish.crimped", (finish) =>
        picture((g) => {
          const sample = bare({ style: "splice", ...(finish ? { finish } : {}) });
          tube(g, "M0,0 H30");
          if (!drawSpliceFinish(sample, g)) symbolOf(doc, sample)?.draw(g);
        }, "-42 -16 64 32"),
      ),
    );
  } else if (node && nodeDegree(doc, node.id) > 0 && !isTerminalNode(doc, node.id)) {
    section(
      body,
      t("looks.breakout"),
      finishTiles(app, node, JUNCTION_FINISHES, "finish.plain", (finish) => breakoutPicture(0, finish)),
    );
  } else if (seg) {
    const cover = (id: string | undefined, every: boolean): void => {
      store.edit((d) => {
        for (const s of every ? d.segments : d.segments.filter((x) => x.id === seg.id)) {
          if (id) s.cover = id;
          else delete s.cover;
        }
      }, "looks-cover");
    };
    const worn = coverLayers(seg.cover);
    if (worn.length > 1) {
      const sum = document.createElement("div");
      sum.className = "looks__sum";
      sum.append(picture((g) => tube(g, "M-32,0 H32", seg.cover), "-32 -8 64 16"));
      const order = document.createElement("span");
      order.textContent = worn.map((c) => t(c.labelKey)).join(" + ");
      sum.append(order);
      body.append(sum);
    }
    section(
      body,
      t("looks.cover"),
      [undefined, ...COVERS].map((c) => ({
        label: t(c?.labelKey ?? "cover.none"),
        on: c ? worn.includes(c) : !worn.length,
        picture: picture((g) => tube(g, "M-32,0 H32", c?.id), "-32 -16 64 32"),
        pick: () => cover(c && toggleCover(findSegment(app.doc, seg.id)?.cover, c.id), false),
      })),
    );
    // the pairs that are bought and fitted together, one press each
    section(
      body,
      t("looks.coverPairs"),
      COVER_PAIRS.map((pair) => ({
        label: t(`cover.pair.${pair.replace("+", "-")}`),
        on: seg.cover === pair,
        picture: picture((g) => tube(g, "M-32,0 H32", pair), "-32 -16 64 32"),
        pick: () => cover(seg.cover === pair ? undefined : pair, false),
      })),
    );
    note(body, t("looks.coverHint"));
    body.append(action(t("looks.coverAll"), () => cover(findSegment(app.doc, seg.id)?.cover, true)));
  } else {
    note(body, t("looks.pick"));
    for (const group of PART_GROUPS)
      section(body, t(`partGroup.${group}`), partTiles(app, group, undefined), false);
    section(body, t("looks.areas"), areaTiles(app), true);
  }

  // a branch end is where a breakout carries on from; anywhere else it is a new one
  const end = node && node.kind !== "connector" && nodeDegree(doc, node.id) === 1 ? node.id : undefined;
  section(
    body,
    t(end ? "looks.placeHere" : "looks.place"),
    BREAKOUTS.map((breakout, index) => ({
      label: t(breakout.labelKey),
      on: false,
      picture: breakoutPicture(index, "moulded"),
      pick: () => {
        let id = "";
        store.edit((d) => {
          id = placeBreakout(d, breakout, viewCenter(app), store.snapEnabled, end).id;
        }, "breakout");
        if (id) store.select({ type: "node", id });
      },
    })),
    node?.kind !== "connector",
  );
}

/* ---------------- walls, holes and parts of the car ---------------- */

const AREA_COLORS = ["#0b7d6f", "#7b8894", "#c47f00", "#c0392b", "#2f6fd0", "#4c9a52"];

function areaPicture(kind: Area["kind"]): SVGSVGElement {
  return picture((g) => {
    if (kind === "wall") {
      el("rect", { x: -30, y: -4, width: 60, height: 8, fill: "#8d99a3" }, g);
      el("circle", { cx: 12, cy: 0, r: 6, fill: palette().paper, stroke: "#e0a400", "stroke-width": 3 }, g);
    } else if (kind === "grommet")
      el("circle", { cx: 0, cy: 0, r: 9, fill: palette().paper, stroke: "#e0a400", "stroke-width": 4 }, g);
    else
      el(
        "rect",
        {
          x: -26,
          y: -12,
          width: 52,
          height: 24,
          rx: 5,
          fill: "#0b7d6f",
          "fill-opacity": 0.12,
          stroke: "#0b7d6f",
          "stroke-width": 2,
          "stroke-dasharray": "5 3",
        },
        g,
      );
  }, "-32 -16 64 32");
}

/** One press puts a wall, a grommet or a zone in the middle of the view, picked to be moved. */
function areaTiles(app: AppContext): Tile[] {
  const { t, store } = app;
  return AREA_KINDS.map((kind) => ({
    label: t(`area.${kind}`),
    on: false,
    picture: areaPicture(kind),
    pick: () => {
      const id = uid("ar");
      store.edit((d) => {
        d.areas = [...(d.areas ?? []), newArea(kind, viewCenter(app), id, t(`area.${kind}.label`))];
      }, "area");
      store.select({ type: "area", id });
    },
  }));
}

function areaSection(app: AppContext, host: HTMLElement, area: Area): void {
  const { t, store } = app;
  const change = (fn: (a: Area) => void): void => {
    store.edit((d) => {
      const own = findArea(d, area.id);
      if (own) fn(own);
    }, "area");
  };
  const inside = shelf(host, "area", t(`area.${area.kind}`), true);
  const name = document.createElement("label");
  name.className = "looks__field";
  const input = document.createElement("input");
  input.value = area.label;
  input.maxLength = 60;
  input.addEventListener("change", () => change((a) => void (a.label = input.value.slice(0, 60))));
  name.append(t("area.name"), input);
  inside.append(name);
  const counts = document.createElement("div");
  counts.className = "looks__counts";
  for (const key of area.kind === "grommet" ? (["w"] as const) : (["w", "h"] as const)) {
    const label = document.createElement("label");
    const box = document.createElement("input");
    box.type = "number";
    box.min = "10";
    box.step = "10";
    box.value = String(Math.round(area[key]));
    box.addEventListener("change", () => {
      const v = Math.max(10, Math.round(Number(box.value)) || 10);
      change((a) => {
        a[key] = v;
        if (a.kind === "grommet") a.h = v;
      });
    });
    label.append(t(area.kind === "grommet" ? "area.size" : `area.${key}`), box);
    counts.append(label);
  }
  inside.append(counts);
  if (area.kind !== "grommet") {
    const colors = document.createElement("div");
    colors.className = "stack looks__bar";
    for (const c of AREA_COLORS) {
      const b = action("", () => change((a) => void (a.color = c)));
      b.style.background = c;
      b.style.width = "28px";
      b.setAttribute("aria-label", c);
      b.setAttribute("aria-pressed", String((area.color ?? "") === c));
      colors.append(b);
    }
    inside.append(colors);
  }
  const bar = document.createElement("div");
  bar.className = "stack looks__bar";
  bar.append(
    action(t("area.delete"), () => {
      store.edit((d) => deleteEntity(d, "area", area.id), "area");
      store.select(null);
    }),
  );
  inside.append(bar);
  note(inside, t("area.hint"));
}

/* ---------------- bringing a picture in ---------------- */

const readAs = (file: File, how: "text" | "url"): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("unreadable"));
    if (how === "text") reader.readAsText(file);
    else reader.readAsDataURL(file);
  });

/**
 * An SVG as a picture held in the drawing.
 *
 * It is shown in an `<image>`, where no script runs and nothing is fetched. It
 * is cleaned all the same, because the drawing can be exported and the file
 * taken apart somewhere that is less careful.
 */
export function svgToArt(source: string): Pick<Artwork, "src" | "w" | "h"> | null {
  const root = new DOMParser().parseFromString(source, "image/svg+xml").documentElement;
  if (root.localName !== "svg" || root.querySelector("parsererror")) return null;
  root
    .querySelectorAll("script, foreignObject, iframe, object, embed, audio, video")
    .forEach((n) => n.remove());
  for (const node of [root, ...root.querySelectorAll("*")])
    for (const attr of [...node.attributes]) {
      const link = attr.localName === "href" && !/^\s*(#|data:image\/(png|jpeg|webp);)/i.test(attr.value);
      if (/^on/i.test(attr.localName) || link) node.removeAttributeNode(attr);
    }

  const view = (root.getAttribute("viewBox") ?? "")
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  const w = view.length === 4 ? view[2]! : parseFloat(root.getAttribute("width") ?? "");
  const h = view.length === 4 ? view[3]! : parseFloat(root.getAttribute("height") ?? "");
  if (!(w > 0) || !(h > 0)) return null;
  if (view.length !== 4) root.setAttribute("viewBox", `0 0 ${w} ${h}`);
  root.setAttribute("width", String(w));
  root.setAttribute("height", String(h));

  const bytes = new TextEncoder().encode(new XMLSerializer().serializeToString(root));
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return { src: `data:image/svg+xml;base64,${btoa(binary)}`, w, h };
}

async function fileToArt(file: File): Promise<Pick<Artwork, "src" | "w" | "h"> | null> {
  if (/svg/.test(file.type) || /\.svg$/i.test(file.name)) return svgToArt(await readAs(file, "text"));
  const src = await readAs(file, "url");
  const image = new Image();
  image.src = src;
  await image.decode();
  return { src, w: image.naturalWidth, h: image.naturalHeight };
}

async function importArt(app: AppContext, nodeId: string): Promise<void> {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".svg,image/svg+xml,image/png,image/jpeg,image/webp";
  const file = await new Promise<File | undefined>((resolve) => {
    input.addEventListener("change", () => resolve(input.files?.[0]));
    input.addEventListener("cancel", () => resolve(undefined));
    input.click();
  });
  if (!file) return;

  const read = await fileToArt(file).catch(() => null);
  if (!read) return app.toast.error(app.t("looks.importFailed"));
  if (read.src.length > ART_LIMIT) return app.toast.error(app.t("looks.importTooBig"));
  const art: Artwork = {
    id: uid("a"),
    name: file.name.replace(/\.[^.]+$/, "").slice(0, 40),
    ...read,
    size: 46,
    turn: 0,
  };
  app.store.edit((doc) => {
    doc.art = [...(doc.art ?? []), art];
    const node = findNode(doc, nodeId);
    if (node) node.style = artStyle(art.id);
  }, "looks-art");
}

/* ---------------- the panel ---------------- */

let watching = false;

export function openLooks(app: AppContext): void {
  openPanel({
    id: PANEL_ID,
    title: app.t("looks.title"),
    width: 348,
    dock: "top-right",
    render: (body) => render(app, body),
  });
  if (watching) return;
  watching = true;
  app.store.on("doc", ({ reason }) => {
    if (!isPanelOpen(PANEL_ID) || reason === "view" || reason === "tool") return;
    // the drag of a connector is a change on every frame, and none of them is
    // one the gallery shows
    if (reason === "move") return;
    const scroller = document.querySelector(".looks")?.parentElement;
    const top = scroller?.scrollTop ?? 0;
    refreshPanels();
    const now = document.querySelector(".looks")?.parentElement;
    if (now) now.scrollTop = reason === "selection" ? 0 : top;
  });
}
