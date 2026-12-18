/**
 * Right-click menu entries, built for whatever was clicked.
 *
 * The menu is the editor's command centre: it gathers the actions that, in a
 * properties panel, would sit far from where the user is actually working.
 * Every action touching the document goes through `store.edit`, so it stays a
 * single undo step.
 */
import {
  addBend,
  addInline,
  connectNodes,
  createJunction,
  deleteEntity,
  findArea,
  findInline,
  findNode,
  findSegment,
  findTable,
  isTerminalNode,
  mateConnectors,
  mateOf,
  mergeNodes,
  nextName,
  tableColumns,
  removeBend,
  segmentPath,
  unmateConnector,
  nodeForTable,
  renameNode,
  segmentEnds,
  splitSegment,
  tableForNode,
  isAutoLinkEnabled,
  isCavityTable,
  spliceNode,
} from "@/core/doc";
import { isCatalog, isDerivedColumn } from "@/core/catalog";
import { connectionCount, deleteConnector } from "@/core/rewire";
import { cavityTable, cavityTableFor } from "@/core/factories";
import { projectT, snapTo } from "@/core/geometry";
import { heldClipping, pasteHeldAt } from "./clipboard";
import {
  addTerminationColumn,
  assignHousing,
  assignTermination,
  createEntry,
  deleteCatalogFlow,
  deleteEntryFlow,
  pickFreeTable,
} from "./catalog";
import { pickFreeColor } from "./colorpicker";
import { menuContributors, openMenu, submenu } from "./menu";
import type { MenuItem } from "./menu";
import { parseCsv } from "@/core/wirelist";
import { TITLE_ROW } from "@/render/tables";
import { placeTable, tellPlacedFar } from "./insert";
import { openLooks } from "./looks";
import { editOnSheet } from "./sheet-edit";
import type { SchematicMenuTarget } from "./schematic";
import type { AppContext } from "@/app/context";
import type { EntityType, HarnessDoc, Point, Selection } from "@/core/types";

/** The cell the right click landed on, when the target is a table. */
export interface MenuCell {
  row: number;
  col: number;
}

export function contextMenuItems(
  app: AppContext,
  target: Selection | null,
  world: Point,
  cell?: MenuCell,
): MenuItem[] {
  const items = target ? itemsForTarget(app, target, world, cell) : backgroundItems(app, world);
  // Deleting is always the last line, apart from the rest, so the hand going
  // for anything else never lands on it. Copying and pasting come just before,
  // in the same place in every menu.
  const tail: MenuItem[] = [];
  while (items.length) {
    const last = items[items.length - 1];
    if (last && "danger" in last && last.danger) tail.unshift(items.pop() as MenuItem);
    else break;
  }
  const both = clipboardItems(app, target, world);
  if (both.length) items.push({ separator: true }, ...both);
  const contributed = contributedItems(app, target, world);
  if (contributed.length) items.push({ separator: true }, ...contributed);
  if (tail.length) items.push({ separator: true }, ...tail);
  return items;
}

/** Copy what was clicked, and put down what is held, exactly where the click was. */
function clipboardItems(app: AppContext, target: Selection | null, world: Point): MenuItem[] {
  const t = app.t;
  const items: MenuItem[] = [];
  // the right click has already put what it hit into the selection, keeping any
  // group that was gathered around it, so the command copies exactly that
  const table = target?.type === "table" ? findTable(app.doc, target.id) : undefined;
  if (target && target.type !== "area" && !(table && (table.kind === "title" || isCatalog(table)))) {
    const group = app.store.selected().length;
    items.push({
      label: group > 1 ? t("menu.copyMany", { n: group }) : t("menu.copy"),
      shortcut: "Ctrl+C",
      run: () => app.commands.run("edit.copy"),
    });
  }
  if (heldClipping()) {
    items.push({ label: t("menu.pasteHere"), shortcut: "Ctrl+V", run: () => pasteHeldAt(app, world) });
  }
  return items;
}

/** If the element is gone, the document having changed under the menu, fall back to the sheet. */
function itemsForTarget(app: AppContext, target: Selection, world: Point, cell?: MenuCell): MenuItem[] {
  switch (target.type) {
    case "node":
      return findNode(app.doc, target.id) ? nodeItems(app, target.id) : backgroundItems(app, world);
    case "segment":
      return findSegment(app.doc, target.id)
        ? segmentItems(app, target.id, world)
        : backgroundItems(app, world);
    case "inline":
      return findInline(app.doc, target.id) ? inlineItems(app, target.id) : backgroundItems(app, world);
    case "area":
      return findArea(app.doc, target.id)
        ? [
            {
              header:
                findArea(app.doc, target.id)?.label ||
                app.t(`area.${findArea(app.doc, target.id)?.kind ?? "zone"}`),
            },
            { label: app.t("menu.drawnAs"), run: () => openLooks(app) },
            {
              label: app.t("menu.rename"),
              run: () =>
                void textFlow(
                  app,
                  "dialog.areaName",
                  () => findArea(app.doc, target.id)?.label ?? "",
                  (doc, value) => {
                    const area = findArea(doc, target.id);
                    if (area) area.label = value.trim();
                  },
                ),
            },
            { separator: true },
            {
              label: app.t("area.delete"),
              danger: true,
              run: () => {
                app.store.edit((d) => deleteEntity(d, "area", target.id), "area");
                app.store.select(null);
              },
            },
          ]
        : backgroundItems(app, world);
    case "table":
      return findTable(app.doc, target.id)
        ? tableItems(app, target.id, cell?.row, cell?.col)
        : backgroundItems(app, world);
    default:
      return backgroundItems(app, world);
  }
}

/* ============================ schematic ============================ */

/**
 * The right-click menu of the schematic for what is not a wire: the background
 * offers the view, and a connector or a splice offers to be deleted.
 */
export function schematicMenuItems(app: AppContext, target: SchematicMenuTarget): MenuItem[] {
  const t = app.t;
  if (target.kind === "background") {
    return [{ label: t("menu.zoomToFit"), shortcut: "F", run: () => app.schematic.fitView() }];
  }
  const node = target.nodeId ? findNode(app.doc, target.nodeId) : undefined;
  // a name with no node on the sheet is a splice unless it has a cavity table to be the connector's
  const splice = node ? node.style === "splice" : !target.hasTable;
  return [
    { header: target.name },
    {
      label: t(splice ? "menu.deleteSplice" : "menu.deleteConnector"),
      danger: true,
      run: () => void deleteConnectorFlow(app, target.name, target.nodeId, splice, target.hasTable === true),
    },
  ];
}

/**
 * Deleting a connector disconnects its wires, deletes its table and takes it
 * off the sheet, so it is asked about first. One undo step brings it all back.
 * A splice has no table, and the question does not say it goes with one.
 */
async function deleteConnectorFlow(
  app: AppContext,
  name: string,
  nodeId: string | undefined,
  splice: boolean,
  hasTable: boolean,
): Promise<void> {
  const wires = connectionCount(app.doc, name);
  const ok = await app.dialogs.confirm({
    title: app.t(splice ? "dialog.deleteSplice.title" : "dialog.deleteConnector.title", { name }),
    body: app.t(
      hasTable
        ? wires === 0
          ? "dialog.deleteConnector.body"
          : wires === 1
            ? "dialog.deleteConnector.bodyWire"
            : "dialog.deleteConnector.bodyWires"
        : wires === 0
          ? "dialog.deleteConnector.bodyNoTable"
          : wires === 1
            ? "dialog.deleteConnector.bodyNoTableWire"
            : "dialog.deleteConnector.bodyNoTableWires",
      { name, n: wires },
    ),
    confirmLabel: app.t("props.delete"),
    danger: true,
  });
  if (!ok) return;
  editDoc(app, (doc) => void deleteConnector(doc, name, nodeId), "delete-connector");
  app.store.select(null);
  app.schematic.focusedWire = null;
  app.schematic.requestRedraw();
}

/* ============================ node ============================ */

function nodeItems(app: AppContext, id: string): MenuItem[] {
  const t = app.t;
  const items: MenuItem[] = [];
  const self = findNode(app.doc, id);
  const terminal = isTerminalNode(app.doc, id);
  const what = self?.kind !== "connector" ? "junction" : self.style === "splice" ? "splice" : "connector";

  // the name first: it says what the menu is about before anything is picked
  items.push({
    header:
      what === "junction"
        ? t(terminal ? "menu.head.end" : "menu.head.junction")
        : `${t(what === "splice" ? "menu.head.splice" : "menu.head.connector")} ${self?.name ?? ""}`.trim(),
  });

  // The action the group was gathered for comes first, and only while there is
  // a group: an entry that is greyed out nine times out of ten teaches nothing
  // about how to reach the tenth.
  const group = selectedNodes(app, id);
  if (group.length > 1) {
    items.push({
      label: t("menu.mergeNodes", { n: group.length }),
      run: () => mergeSelectedNodes(app, group, id),
    });
  }
  if (group.length === 2) {
    const [a, b] = group as [string, string];
    items.push({ label: t("menu.mateConnectors"), run: () => mateFlow(app, a, b) });
  }
  if (group.length > 1) items.push({ separator: true });

  // what is reached for most: how it looks, its name, its table, a branch from it
  items.push({
    label: t(what === "junction" ? "menu.finish" : "menu.drawnAs"),
    run: () => looksOf(app, { type: "node", id }),
  });
  if (what !== "junction") items.push({ label: t("menu.rename"), run: () => void renameFlow(app, id) });
  const linked = what === "connector" ? tableForNode(app.doc, id) : undefined;
  if (linked) {
    items.push({
      label: t("menu.selectLinkedTable"),
      run: () => app.store.select({ type: "table", id: linked.id }),
    });
  }
  items.push({ label: t("menu.branchFrom"), shortcut: "B", run: () => startBranchFrom(app, id) });

  // what it is: only a branch end can be one of the three
  if (terminal) {
    const mark = (here: boolean): string => (here ? "● " : "○ ");
    items.push({
      label: t("menu.turnInto"),
      items: [
        { label: mark(what === "connector") + t("menu.connector"), run: () => void makeConnector(app, id) },
        { label: mark(what === "splice") + t("menu.splice"), run: () => void makeSplice(app, id) },
        { label: mark(what === "junction") + t("menu.junction"), run: () => void makeJunction(app, id) },
      ],
    });
  }

  // the rest, kept one step away
  const more: MenuItem[] = [];
  const joined = mateOf(app.doc, id);
  if (joined) {
    more.push({
      label: t("menu.unmateConnector", { name: joined.name || t("validate.nodeUnnamed") }),
      run: () => editDoc(app, (doc) => void unmateConnector(doc, id), "unmate"),
    });
  }
  if (what === "connector") {
    if (linked) more.push({ label: t("menu.housing"), run: () => void assignHousing(app, linked.id) });
    else more.push({ label: t("menu.createCavityTable"), run: () => createCavityTable(app, id) });
  }
  if (terminal) {
    more.push({
      label: t("menu.noteRefs"),
      run: () =>
        void textFlow(
          app,
          "dialog.refs",
          () => findNode(app.doc, id)?.refs ?? "",
          (doc, value) => {
            const node = findNode(doc, id);
            if (node) node.refs = value.trim();
          },
        ),
    });
  }
  more.push({ label: t("menu.coordinates"), run: () => void coordinatesFlow(app, id) });
  items.push(submenu(t("menu.more"), more));

  items.push({ separator: true });
  items.push({
    label: t(
      what === "connector"
        ? "menu.deleteConnector"
        : what === "splice"
          ? "menu.deleteSplice"
          : "menu.deleteNode",
    ),
    danger: true,
    run: () => removeEntity(app, "node", id),
  });
  return items;
}

/**
 * The nodes the menu should act on: those selected, provided the one clicked is
 * among them. Right-clicking outside the group has already replaced it, so this
 * only ever falls back when a menu outlives the selection it was built from.
 */
function selectedNodes(app: AppContext, id: string): string[] {
  const ids = app.store
    .selected()
    .filter((s) => s.type === "node" && findNode(app.doc, s.id))
    .map((s) => s.id);
  return ids.includes(id) ? ids : [id];
}

/**
 * Mates two connectors. It refuses on a node the bundle runs through, because a
 * joint is between two ends, and says so rather than doing nothing.
 */
function mateFlow(app: AppContext, a: string, b: string): void {
  if (!editDoc(app, (doc) => void mateConnectors(doc, a, b), "mate")) {
    app.toast.error(app.t("toast.mateRefused"));
    return;
  }
  const name = (id: string): string => findNode(app.doc, id)?.name || app.t("validate.nodeUnnamed");
  app.toast.show(app.t("toast.mated", { a: name(a), b: name(b) }));
}

function mergeSelectedNodes(app: AppContext, ids: readonly string[], intoId: string): void {
  let merged = 0;
  editDoc(app, (doc) => (merged = mergeNodes(doc, ids, intoId)), "merge-nodes");
  if (!merged) return;
  // the group is gone, and what is left is the one node it became
  app.store.select({ type: "node", id: intoId });
  app.toast.show(app.t("toast.nodesMerged", { n: merged + 1 }));
}

/** Exact coordinates: dragging is almost always enough, but not for dimensioning. */
async function coordinatesFlow(app: AppContext, id: string): Promise<void> {
  const node = findNode(app.doc, id);
  if (!node) return;
  const value = await app.dialogs.prompt({
    title: app.t("dialog.coordinates.title"),
    label: app.t("dialog.coordinates.label"),
    value: `${node.x}, ${node.y}`,
  });
  if (value === null) return;
  const parts = value
    .split(/[,;\s]+/)
    .filter(Boolean)
    .map(Number);
  const [x, y] = parts;
  if (parts.length < 2 || !Number.isFinite(x) || !Number.isFinite(y)) return;
  editDoc(app, (doc) => {
    const target = findNode(doc, id);
    if (target) {
      target.x = x as number;
      target.y = y as number;
    }
  });
}

/**
 * Draws an end as one of the symbols, for an end that no housing or termination
 * says anything about. It is auto-named only when it has no name yet: a
 * draughtsman who named the node must not see that name overwritten.
 */
/** Opens the gallery on one thing, which it finds by its being the one selected. */
function looksOf(app: AppContext, target: Selection): void {
  app.store.select(target);
  openLooks(app);
}

/** A plain junction: a point the bundle ends at, with no name and no table. */
function makeJunction(app: AppContext, id: string): void {
  editDoc(
    app,
    (doc) => {
      const node = findNode(doc, id);
      if (node) node.kind = "junction";
    },
    "junction",
  );
}

/**
 * A splice has a name and joins the wires that reach it, and takes no cavity
 * table. A connector that had one stops owning it: the table stays on the
 * sheet, as a table of its own, and the splice is named afresh, because the old
 * name is what the table and the wires to it go by.
 */
async function makeSplice(app: AppContext, id: string): Promise<void> {
  const node = findNode(app.doc, id);
  if (!node) return;
  const table = node.kind === "connector" && node.style !== "splice" ? tableForNode(app.doc, id) : undefined;
  if (table) {
    const ok = await app.dialogs.confirm({
      title: app.t("dialog.makeSplice.title", { name: node.name }),
      body: app.t("dialog.makeSplice.body", { name: node.name }),
      confirmLabel: app.t("dialog.confirm"),
    });
    if (!ok) return;
  }
  editDoc(app, (doc) => void spliceNode(doc, id), "splice");
}

/**
 * A connector is what its cavity table says it is: the table gives it its name
 * and, through the housing and terminations it names, the way it is drawn. So
 * making one means picking the table it is to have, from those that belong to
 * nothing yet, or starting a new one. A new one asks for its housing straight
 * away, because that is the next thing it needs.
 */
async function makeConnector(app: AppContext, id: string): Promise<void> {
  const node = findNode(app.doc, id);
  if (!node) return;
  if (node.kind === "connector" && node.style !== "splice" && tableForNode(app.doc, id)) return;

  const free = app.doc.tables.filter((tb) => isCavityTable(tb) && !nodeForTable(app.doc, tb));
  const choice = free.length ? await pickFreeTable(app, free) : ({ type: "new" } as const);
  if (!choice) return;

  if (choice.type === "pick") {
    const taken = (name: string): boolean => app.doc.nodes.some((n) => n.id !== id && n.name === name);
    let refused = "";
    editDoc(
      app,
      (doc) => {
        const target = findNode(doc, id);
        const table = findTable(doc, choice.key);
        if (!target || !table) return;
        target.kind = "connector";
        if (target.style === "splice" || target.style === "none") target.style = "plug";
        table.node = target.id;
        const name = /^([A-Za-z0-9_+-]+)/.exec(table.title ?? "")?.[1] ?? "";
        if (name && name !== target.name) {
          if (taken(name)) refused = name;
          else renameNode(doc, target, name);
        }
      },
      "connector",
    );
    if (refused) app.toast.error(app.t("toast.connectorNameTaken", { name: refused }));
    return;
  }

  let created = "";
  let far = false;
  const changed = editDoc(
    app,
    (doc) => {
      const target = findNode(doc, id);
      if (!target) return;
      target.kind = "connector";
      if (target.style === "splice" || target.style === "none") target.style = "plug";
      if (!target.name) target.name = nextName(doc, "C");
      const table = cavityTableFor(app.t, target);
      table.x = snapTo(table.x, app.store.snapEnabled);
      table.y = snapTo(table.y, app.store.snapEnabled);
      far = placeTable(app, doc, table);
      created = table.id;
    },
    "connector",
  );
  if (!changed || !created) return;
  app.store.select({ type: "table", id: created });
  if (far) tellPlacedFar(app, created);
  await assignHousing(app, created);
}

async function renameFlow(app: AppContext, id: string): Promise<void> {
  const node = findNode(app.doc, id);
  if (!node) return;
  const value = await app.dialogs.prompt({
    title: app.t("dialog.rename.title"),
    label: app.t("dialog.rename.label"),
    value: node.name,
  });
  if (value === null) return;

  let updated = 0;
  const changed = editDoc(
    app,
    (doc) => {
      const target = findNode(doc, id);
      if (target) updated = renameNode(doc, target, value.trim());
    },
    "rename",
  );
  if (changed && updated > 0) app.toast.show(app.t("toast.renamedRefs", { n: updated }));
}

function createCavityTable(app: AppContext, id: string): void {
  let created = "";
  let far = false;
  const changed = editDoc(
    app,
    (doc) => {
      const node = findNode(doc, id);
      if (!node) return;
      const table = cavityTableFor(app.t, node, app.doc.wireUnit);
      table.x = snapTo(table.x, app.store.snapEnabled);
      table.y = snapTo(table.y, app.store.snapEnabled);
      far = placeTable(app, doc, table);
      created = table.id;
    },
    "add-table",
  );
  if (!changed || !created) return;
  app.store.select({ type: "table", id: created });
  if (far) tellPlacedFar(app, created);
}

/* ============================ branch ============================ */

function segmentItems(app: AppContext, id: string, world: Point): MenuItem[] {
  const t = app.t;
  const seg = findSegment(app.doc, id);
  const len = seg?.len.trim();
  return [
    { header: len ? t("menu.head.branchLen", { len }) : t("menu.head.branch") },
    { label: t("menu.cover"), run: () => looksOf(app, { type: "segment", id }) },
    {
      label: t("menu.length"),
      run: () =>
        void textFlow(
          app,
          "dialog.length",
          () => findSegment(app.doc, id)?.len ?? "",
          (doc, value) => {
            const segment = findSegment(doc, id);
            if (segment) segment.len = value.trim();
          },
        ),
    },
    { separator: true },
    { label: t("menu.branchOff"), run: () => branchOffAt(app, id, world) },
    { label: t("menu.addInline"), run: () => addInlineAt(app, id, world) },
    ...bendItems(app, id, world),
    submenu(t("menu.more"), [
      { label: t("menu.splitSegment"), run: () => splitAt(app, id, world) },
      {
        label: t("menu.covering"),
        run: () =>
          void textFlow(
            app,
            "dialog.covering",
            () => findSegment(app.doc, id)?.refs ?? "",
            (doc, value) => {
              const segment = findSegment(doc, id);
              if (segment) segment.refs = value.trim();
            },
          ),
      },
    ]),
    { separator: true },
    { label: t("menu.deleteSegment"), danger: true, run: () => removeEntity(app, "segment", id) },
  ];
}

/** A new branch leaving this one where it was clicked: the split point is where drawing starts. */
function branchOffAt(app: AppContext, segmentId: string, world: Point): void {
  const node = splitQuiet(app, segmentId, world);
  if (node) startBranchFrom(app, node);
}

/** Splits a branch at a point and gives back the new node, saying nothing. */
function splitQuiet(app: AppContext, segmentId: string, world: Point): string {
  const pos = positionOn(app, segmentId, world);
  let created = "";
  editDoc(
    app,
    (doc) => {
      const segment = findSegment(doc, segmentId);
      if (segment) created = splitSegment(doc, segment, pos)?.id ?? "";
    },
    "split",
  );
  return created;
}

/** How near the click has to land on a bend to be about that bend. */
const BEND_REACH = 12;

/**
 * Adding or taking away a bend.
 *
 * Which of the two is offered depends on whether the click landed on a bend
 * that is already there, because both at once on the same branch would mean
 * reading two nearly identical lines to find the one wanted.
 */
function bendItems(app: AppContext, id: string, world: Point): MenuItem[] {
  const seg = findSegment(app.doc, id);
  if (!seg) return [];

  // a branch cornering by itself is offered the other corner rather than a bend
  // of its own: two ways to do the same thing, one of which then stops the
  // corner following the node about, is a trap and not a choice
  if (app.doc.square && !seg.points?.length) {
    const path = segmentPath(app.doc, seg);
    if (path && path.length > 2) {
      return [
        {
          label: app.t("menu.flipBend"),
          run: () =>
            editDoc(
              app,
              (doc) => {
                const target = findSegment(doc, id);
                if (!target) return;
                if (target.flip) delete target.flip;
                else target.flip = true;
              },
              "flip-bend",
            ),
        },
      ];
    }
  }

  const near = (seg.points ?? []).findIndex((p) => Math.hypot(p.x - world.x, p.y - world.y) <= BEND_REACH);
  if (near >= 0) {
    return [
      {
        label: app.t("menu.removeBend"),
        run: () =>
          editDoc(
            app,
            (doc) => {
              const target = findSegment(doc, id);
              if (target) removeBend(target, near);
            },
            "remove-bend",
          ),
      },
    ];
  }
  return [
    {
      label: app.t("menu.addBend"),
      run: () =>
        editDoc(
          app,
          (doc) => {
            const target = findSegment(doc, id);
            const snap = app.store.snapEnabled;
            if (target) addBend(doc, target, { x: snapTo(world.x, snap), y: snapTo(world.y, snap) });
          },
          "add-bend",
        ),
    },
  ];
}

/** Position along the branch of the clicked point; the middle if the branch is no longer valid. */
function positionOn(app: AppContext, segmentId: string, world: Point): number {
  const segment = findSegment(app.doc, segmentId);
  if (!segment) return 0.5;
  const ends = segmentEnds(app.doc, segment);
  return ends ? projectT(ends[0], ends[1], world) : 0.5;
}

function addInlineAt(app: AppContext, segmentId: string, world: Point): void {
  const pos = positionOn(app, segmentId, world);
  let created = "";
  const changed = editDoc(
    app,
    (doc) => {
      if (!findSegment(doc, segmentId)) return;
      created = addInline(doc, segmentId, pos, app.t("table.inline.default")).id;
    },
    "add-inline",
  );
  if (changed && created) app.store.select({ type: "inline", id: created });
}

function splitAt(app: AppContext, segmentId: string, world: Point): void {
  const pos = positionOn(app, segmentId, world);
  let created = "";
  let len = "";
  const changed = editDoc(
    app,
    (doc) => {
      const segment = findSegment(doc, segmentId);
      if (!segment) return;
      len = segment.len.trim();
      created = splitSegment(doc, segment, pos)?.id ?? "";
    },
    "split",
  );
  if (!changed || !created) return;
  app.store.select({ type: "node", id: created });
  if (len) app.toast.show(app.t("toast.branchSplit", { len }));
}

/* ============================ inline label ============================ */

/** Ready-made colours: the same ones the labels of reference drawings use. */
const INLINE_COLORS: ReadonlyArray<{ key: string; hex: string }> = [
  { key: "color.orange", hex: "#e8942a" },
  { key: "color.green", hex: "#5aa060" },
  { key: "color.beige", hex: "#c9b273" },
  { key: "color.dark", hex: "#444444" },
  { key: "color.red", hex: "#c62828" },
  { key: "color.blue", hex: "#1d4fd7" },
];

function inlineItems(app: AppContext, id: string): MenuItem[] {
  const t = app.t;
  const items: MenuItem[] = [
    { header: findInline(app.doc, id)?.text || t("table.inline.default") },
    {
      label: t("menu.editText"),
      run: () =>
        void textFlow(
          app,
          "dialog.text",
          () => findInline(app.doc, id)?.text ?? "",
          (doc, value) => {
            const inline = findInline(doc, id);
            if (inline) inline.text = value;
          },
        ),
    },
  ];
  const colors: MenuItem[] = [];

  const paint = (hex: string): void =>
    void editDoc(
      app,
      (doc) => {
        const inline = findInline(doc, id);
        if (inline) inline.color = hex;
      },
      "inline-color",
    );

  const now = (findInline(app.doc, id)?.color ?? "").toLowerCase();
  for (const color of INLINE_COLORS) {
    // the one it already is says so, because a list of colours with no mark on
    // it makes you change one to find out which you had
    const chosen = now === color.hex;
    colors.push({ label: `${chosen ? "● " : "○ "}${t(color.key)}`, run: () => paint(color.hex) });
  }
  colors.push({
    label: t("menu.freeColor"),
    run: () => pickFreeColor(now, paint),
  });
  items.push(submenu(t("menu.colorHeader"), colors));

  items.push({ separator: true });
  items.push({ label: t("menu.deleteInline"), danger: true, run: () => removeEntity(app, "inline", id) });
  return items;
}

/* ============================ table ============================ */

/**
 * The housing and termination tables are lists of things, not grids: a row is
 * an entry, added through the form and deleted with a question when anything
 * uses it; there are no columns to add and no connector to tie them to.
 */
function catalogItems(app: AppContext, id: string, row?: number, col?: number): MenuItem[] {
  const t = app.t;
  const table = findTable(app.doc, id);
  if (!table || !isCatalog(table)) return [];
  const items: MenuItem[] = [];
  const kind = table.kind;

  if (row !== undefined && col !== undefined) {
    if (row < 0 || !isDerivedColumn(kind, col)) {
      items.push({
        label: t("menu.editCell"),
        run: () => editOnSheet(app, { selection: { type: "table", id }, row, col }),
      });
    }
    if (row >= 0) {
      items.push({ header: t("props.table.rowMenu", { n: row + 1 }) });
      items.push({
        label: t("props.table.moveUp"),
        disabled: row === 0,
        run: () => moveRow(app, id, row, -1),
      });
      items.push({
        label: t("props.table.moveDown"),
        disabled: row >= table.rows.length - 1,
        run: () => moveRow(app, id, row, 1),
      });
      items.push({
        label: t("props.table.deleteRow"),
        danger: true,
        run: () => void deleteEntryFlow(app, id, row),
      });
    }
    items.push({ separator: true });
  }
  items.push({
    label: t(kind === "housings" ? "catalog.new.housing" : "catalog.new.termination"),
    run: () => void createEntry(app, kind),
  });
  items.push({
    label: t("menu.renameTitle"),
    run: () => editOnSheet(app, { selection: { type: "table", id }, row: TITLE_ROW, col: 0 }),
  });
  items.push({ separator: true });
  items.push({ label: t("menu.deleteTable"), danger: true, run: () => void deleteCatalogFlow(app, id) });
  return items;
}

function tableItems(app: AppContext, id: string, row?: number, col?: number): MenuItem[] {
  const t = app.t;
  const table = findTable(app.doc, id);
  const items: MenuItem[] = [];
  if (table && isCatalog(table)) return catalogItems(app, id, row, col);

  if (table && table.kind !== "title") {
    items.push({ header: (table.title ?? "").split(" - ")[0] || t("props.table.title") });
    // actions on the cell that was hit: these used to live in the side grid
    if (row !== undefined && col !== undefined) {
      items.push({
        label: t("menu.editCell"),
        run: () => editOnSheet(app, { selection: { type: "table", id }, row, col }),
      });
      if (row >= 0) {
        items.push(
          submenu(t("props.table.rowMenu", { n: row + 1 }), [
            { label: t("props.table.insertAbove"), run: () => insertRow(app, id, row) },
            { label: t("props.table.insertBelow"), run: () => insertRow(app, id, row + 1) },
            { label: t("props.table.moveUp"), disabled: row === 0, run: () => moveRow(app, id, row, -1) },
            {
              label: t("props.table.moveDown"),
              disabled: row >= (table.rows.length ?? 1) - 1,
              run: () => moveRow(app, id, row, 1),
            },
            { separator: true },
            { label: t("props.table.deleteRow"), danger: true, run: () => deleteRow(app, id, row) },
          ]),
        );
      }
      items.push(
        submenu(t("menu.columnHeader", { n: col + 1 }), [
          { label: t("menu.insertColumn"), run: () => insertColumn(app, id, col + 1) },
          { separator: true },
          {
            label: t("props.table.deleteColumn", { n: col + 1 }),
            danger: true,
            run: () => deleteColumn(app, id, col),
          },
        ]),
      );
    }
    items.push({ label: t("menu.addRow"), run: () => addRow(app, id) });
    const linked = nodeForTable(app.doc, table);
    if (linked) {
      items.push({
        label: t("menu.selectLinkedNode"),
        run: () => app.store.select({ type: "node", id: linked.id }),
      });
    }
    const more: MenuItem[] = [];

    // what a connector is made of is picked from the catalogues, not typed
    if (isCavityTable(table)) {
      more.push({
        label: table.housing ? t("menu.housingIs", { name: table.housing }) : t("menu.housing"),
        run: () => void assignHousing(app, id),
      });
      const termination = tableColumns(table).termination;
      if (termination === undefined) {
        more.push({ label: t("menu.addTerminationColumn"), run: () => addTerminationColumn(app, id) });
      } else if (row !== undefined && row >= 0 && col === termination) {
        items.push({ label: t("menu.termination"), run: () => void assignTermination(app, id, row) });
      }
    }

    more.push({
      label: t("menu.renameTitle"),
      run: () => editOnSheet(app, { selection: { type: "table", id }, row: TITLE_ROW, col: 0 }),
    });
    more.push({ label: t("props.table.importCsv"), run: () => void importCsvFlow(app, id) });
    more.push({ label: t("menu.linkToConnector"), run: () => linkTableMenu(app, id) });
    const tracking = isAutoLinkEnabled(table);
    more.push({
      label: t(tracking ? "menu.autoLinkOff" : "menu.autoLinkOn"),
      run: () => {
        app.store.edit((doc) => {
          const target = findTable(doc, id);
          if (!target) return;
          if (tracking) target.autoLink = false;
          else delete target.autoLink;
        }, "table.autolink");
      },
    });
    items.push(submenu(t("menu.more"), more));
    items.push({ separator: true });
  }

  items.push({ label: t("menu.deleteTable"), danger: true, run: () => void deleteTableFlow(app, id) });
  return items;
}

/* ---------------- row and column operations ---------------- */

function insertRow(app: AppContext, id: string, at: number): void {
  editDoc(app, (doc) => {
    const table = findTable(doc, id);
    if (!table) return;
    const width = Math.max(1, table.head?.length ?? table.rows[0]?.length ?? 1);
    table.rows.splice(Math.max(0, Math.min(at, table.rows.length)), 0, new Array<string>(width).fill(""));
  });
}

function moveRow(app: AppContext, id: string, from: number, delta: number): void {
  editDoc(app, (doc) => {
    const table = findTable(doc, id);
    const to = from + delta;
    if (!table || to < 0 || to >= table.rows.length) return;
    const [row] = table.rows.splice(from, 1);
    if (row) table.rows.splice(to, 0, row);
  });
}

function deleteRow(app: AppContext, id: string, at: number): void {
  editDoc(app, (doc) => {
    const table = findTable(doc, id);
    if (table && table.rows.length > 1) table.rows.splice(at, 1);
  });
}

function insertColumn(app: AppContext, id: string, at: number): void {
  editDoc(app, (doc) => {
    const table = findTable(doc, id);
    if (!table) return;
    const head = table.head ?? (table.head = []);
    const width = Math.max(head.length, ...table.rows.map((r) => r.length), 1);
    while (head.length < width) head.push("");
    head.splice(at, 0, app.t("table.head.column"));
    for (const row of table.rows) {
      while (row.length < width) row.push("");
      row.splice(at, 0, "");
    }
  });
}

function deleteColumn(app: AppContext, id: string, at: number): void {
  editDoc(app, (doc) => {
    const table = findTable(doc, id);
    if (!table) return;
    const width = Math.max(table.head?.length ?? 0, ...table.rows.map((r) => r.length), 1);
    if (width <= 1) return;
    table.head?.splice(at, 1);
    for (const row of table.rows) row.splice(at, 1);
  });
}

/** CSV import: replaces the table's headers and rows. */
async function importCsvFlow(app: AppContext, id: string): Promise<void> {
  const text = await app.pickCsv();
  if (text === null) return;
  const rows = parseCsv(text);
  if (!rows.length) {
    app.toast.error(app.t("toast.csvEmpty"));
    return;
  }
  const [head, ...body] = rows;
  app.store.edit((doc) => {
    const table = findTable(doc, id);
    if (!table || !head) return;
    table.head = head;
    table.rows = body.length ? body : [new Array<string>(head.length).fill("")];
    const width = head.length;
    for (const row of table.rows) while (row.length < width) row.push("");
  }, "table.csv");
  app.toast.show(app.t("toast.csvImported", { n: Math.max(0, rows.length - 1) }));
}

/** Choosing the connector to tie the cavity table to. */
function linkTableMenu(app: AppContext, id: string): void {
  const t = app.t;
  // a splice takes no cavity table
  const connectors = app.doc.nodes.filter((n) => n.kind === "connector" && n.style !== "splice");
  const items: MenuItem[] = [
    { header: t("props.field.linkedNode") },
    {
      label: t("props.linkedNode.none"),
      run: () =>
        editDoc(app, (doc) => {
          const table = findTable(doc, id);
          if (table) delete table.node;
        }),
    },
  ];
  for (const node of connectors) {
    items.push({
      label: node.name || t("props.linkedNode.unnamed"),
      run: () => {
        editDoc(app, (doc) => {
          const table = findTable(doc, id);
          if (table) table.node = node.id;
        });
        app.toast.show(t("toast.tableLinked", { name: node.name || t("props.linkedNode.unnamed") }));
      },
    });
  }
  const box = { x: window.innerWidth / 2 - 110, y: window.innerHeight / 3 };
  openMenu(box.x, box.y, items);
}

function addRow(app: AppContext, id: string): void {
  editDoc(
    app,
    (doc) => {
      const table = findTable(doc, id);
      if (!table) return;
      const width = Math.max(1, (table.head ?? table.rows[0] ?? [""]).length);
      table.rows.push(new Array<string>(width).fill(""));
    },
    "add-row",
  );
}

/** A table with data in it never disappears without an explicit confirmation. */
async function deleteTableFlow(app: AppContext, id: string): Promise<void> {
  const table = findTable(app.doc, id);
  if (!table) return;
  if (isCatalog(table)) {
    await deleteCatalogFlow(app, id);
    return;
  }
  const filled = table.rows.some((row) => row.some((c) => c.trim() !== ""));
  if (filled) {
    const ok = await app.dialogs.confirm({
      title: app.t("menu.deleteTable"),
      body: app.t("dialog.deleteTable.body", { title: table.title ?? app.t("props.table.title") }),
      confirmLabel: app.t("props.delete"),
      danger: true,
    });
    if (!ok) return;
  }
  removeEntity(app, "table", id);
}

/* ============================ sfondo ============================ */

function backgroundItems(app: AppContext, world: Point): MenuItem[] {
  const t = app.t;
  return [
    { label: t("menu.branchHere"), shortcut: "B", run: () => startBranchHere(app, world) },
    { separator: true },
    { label: t("menu.fitView"), shortcut: "F", run: () => app.renderer.fitView() },
    { label: t("cmd.separate"), run: () => app.commands.run("arrange.separate") },
    { label: t("cmd.guide"), shortcut: "F1", run: () => app.showGuide() },
    { label: t("menu.addCavityTable"), run: () => addCavityTableAt(app, world) },
  ];
}

/**
 * Branch drawing starts from the selected node: selection and tool are the only
 * channel into the interaction module, which exposes nothing else.
 */
function startBranchFrom(app: AppContext, nodeId: string): void {
  app.store.select({ type: "node", id: nodeId });
  app.store.setTool("branch");
}

function startBranchHere(app: AppContext, world: Point): void {
  const snap = app.store.snapEnabled;
  let created = "";
  const changed = editDoc(
    app,
    (doc) => {
      created = createJunction(doc, snapTo(world.x, snap), snapTo(world.y, snap)).id;
    },
    "add-node",
  );
  if (changed && created) startBranchFrom(app, created);
}

function addCavityTableAt(app: AppContext, world: Point): void {
  const snap = app.store.snapEnabled;
  let created = "";
  let far = false;
  const changed = editDoc(
    app,
    (doc) => {
      const table = cavityTable(app.t, snapTo(world.x, snap), snapTo(world.y, snap), undefined, doc.wireUnit);
      far = placeTable(app, doc, table);
      created = table.id;
    },
    "add-table",
  );
  if (!changed || !created) return;
  app.store.select({ type: "table", id: created });
  if (far) tellPlacedFar(app, created);
}

/* ============================ utilità comuni ============================ */

/**
 * Edits the document and refreshes the panels: the redraw comes from the store,
 * the panel fields do not.
 */
function editDoc(app: AppContext, mutate: (doc: HarnessDoc) => void, reason = "menu"): boolean {
  const changed = app.store.edit(mutate, reason);
  // the open panels, check and plugins, may depend on the document
  if (changed) app.refreshProps();
  return changed;
}

/**
 * Text dialog on a property: `prefix` is the root of the i18n keys
 * (`<prefix>.title` e `<prefix>.label`).
 */
async function textFlow(
  app: AppContext,
  prefix: string,
  read: () => string,
  write: (doc: HarnessDoc, value: string) => void,
): Promise<void> {
  const value = await app.dialogs.prompt({
    title: app.t(`${prefix}.title`),
    label: app.t(`${prefix}.label`),
    value: read(),
  });
  if (value === null) return;
  editDoc(app, (doc) => write(doc, value), "edit-field");
}

function removeEntity(app: AppContext, type: EntityType, id: string): void {
  const changed = editDoc(app, (doc) => deleteEntity(doc, type, id), "delete");
  const selection = app.store.selection;
  if (changed && selection && selection.type === type && selection.id === id) app.store.select(null);
}

/**
 * Entries added from outside. Contributions come through the single registry in
 * `menu.ts`, which is also where plugins register by way of the host. A plugin
 * error must never stop the menu from opening.
 */
function contributedItems(app: AppContext, target: Selection | null, world: Point): MenuItem[] {
  const out: MenuItem[] = [];
  for (const contributor of menuContributors()) {
    try {
      const items = contributor({ target, world, app });
      if (Array.isArray(items)) out.push(...items);
    } catch (err) {
      console.error("[harness] a menu contribution failed", err);
    }
  }
  return out;
}

/* ============================ tools on the sheet ============================ */

/**
 * The same actions the menu offers, for the tool rail: one tool, one click on
 * the drawing, and the action happens where the click was.
 */
export const sheetActions = {
  /** A connector at a branch end, or on a new stub where the click fell. */
  async connectorAt(app: AppContext, target: Selection | null, world: Point): Promise<void> {
    const id = endFor(app, target, world);
    if (id) await makeConnector(app, id);
  },
  /** A splice at a branch end, or on a new stub where the click fell. */
  async spliceAt(app: AppContext, target: Selection | null, world: Point): Promise<void> {
    const id = endFor(app, target, world);
    if (id) await makeSplice(app, id);
  },
  labelAt(app: AppContext, target: Selection | null, world: Point): boolean {
    if (target?.type !== "segment") return false;
    addInlineAt(app, target.id, world);
    return true;
  },
  erase(app: AppContext, target: Selection | null): boolean {
    if (!target) return false;
    removeEntity(app, target.type, target.id);
    return true;
  },
};

/** How far from the branch a new stub reaches out. */
const STUB = 64;

/**
 * The node a connector or a splice goes on. A branch end is used as it is; a
 * click on a branch, or on a node the bundle runs through, grows a short stub
 * there, the way a breakout is drawn; a click on nothing puts a node down.
 */
function endFor(app: AppContext, target: Selection | null, world: Point): string {
  const snap = app.store.snapEnabled;
  if (target?.type === "node" && isTerminalNode(app.doc, target.id)) return target.id;
  let from = "";
  if (target?.type === "node") from = target.id;
  else if (target?.type === "segment") from = splitQuiet(app, target.id, world);
  if (target && !from) return "";
  let made = "";
  editDoc(
    app,
    (doc) => {
      if (!from) {
        made = createJunction(doc, snapTo(world.x, snap), snapTo(world.y, snap)).id;
        return;
      }
      const base = findNode(doc, from);
      if (!base) return;
      // out of the way of the bundle: up from a level one, right from an upright one
      const seg = doc.segments.find((s) => s.a === from || s.b === from);
      const other = seg ? findNode(doc, seg.a === from ? seg.b : seg.a) : undefined;
      const level = !other || Math.abs(other.x - base.x) >= Math.abs(other.y - base.y);
      const end = createJunction(doc, base.x + (level ? 0 : STUB), base.y - (level ? STUB : 0));
      connectNodes(doc, from, end.id);
      made = end.id;
    },
    "stub",
  );
  return made;
}
