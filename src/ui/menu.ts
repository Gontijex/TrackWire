/**
 * Shared floating menu, used both by right-clicking the sheet and by the
 * dropdown buttons in the top bar.
 *
 * At most one exists at a time: opening another closes the previous one, so no
 * orphan menus are left behind when moving from one button to the next.
 */
import { t } from "@/i18n";
import type { AppContext } from "@/app/context";
import type { Point, Selection } from "@/core/types";

export type MenuItem =
  | { label: string; run: () => void; danger?: boolean; disabled?: boolean; shortcut?: string }
  | { label: string; items: MenuItem[]; disabled?: boolean }
  | { separator: true }
  | { header: string };

/**
 * A group of rarer entries behind one line: picking it shows them in place of
 * the menu, with a way back at the top. A long menu becomes a short one whose
 * first lines are the ones reached for, without hiding anything.
 */
export function submenu(label: string, items: MenuItem[]): MenuItem {
  return { label, items };
}

/** Contesto passato a chi aggiunge voci al menù contestuale (plugin). */
export interface MenuContext {
  target: Selection | null;
  world: Point;
  app: AppContext;
}

export type MenuContributor = (ctx: MenuContext) => MenuItem[];

/* ---------------- contribution registry ---------------- */

const contributors = new Set<MenuContributor>();

/**
 * Adds entries to the right-click menu. The returned function removes the
 * contribution, which is what lets a plugin disappear without reloading the
 * pagina.
 */
export function registerMenuContributor(fn: MenuContributor): () => void {
  contributors.add(fn);
  return () => {
    contributors.delete(fn);
  };
}

export function menuContributors(): MenuContributor[] {
  return [...contributors];
}

/* ---------------- state of the open menu ---------------- */

interface Entry {
  el: HTMLElement;
  run: () => void;
  /** Opens a group instead of running: the menu stays up. */
  opens?: boolean;
}

/** The menus the open one was reached from, for the way back. */
let trail: { items: MenuItem[]; title: string }[] = [];
let anchor = { x: 0, y: 0 };

let host: HTMLDivElement | null = null;
/** Only the entries that can really be picked: arrows skip headers and disabled items. */
let entries: Entry[] = [];
let activeIndex = -1;
/** The element that held focus before opening, to hand it back on close. */
let opener: HTMLElement | null = null;

const isSeparator = (item: MenuItem): item is { separator: true } => "separator" in item;
const isHeader = (item: MenuItem): item is { header: string } => "header" in item;
const isGroup = (item: MenuItem): item is { label: string; items: MenuItem[]; disabled?: boolean } =>
  "items" in item;

export function isMenuOpen(): boolean {
  return host !== null;
}

export function closeMenu(): void {
  destroy(true);
}

function destroy(restoreFocus: boolean): void {
  if (!host) return;
  window.removeEventListener("pointerdown", onPointerDown, true);
  window.removeEventListener("keydown", onKeyDown, true);
  window.removeEventListener("wheel", onWheel, true);
  window.removeEventListener("blur", onWindowBlur);
  host.remove();
  host = null;
  entries = [];
  trail = [];
  activeIndex = -1;
  const previous = opener;
  opener = null;
  if (restoreFocus && previous && previous.isConnected) previous.focus({ preventScroll: true });
}

/**
 * Opens the menu at the given screen coordinates. The list is cleaned of
 * redundant separators, so whoever assembles the menu, plugins included, can
 * add them without worrying about duplicates or a trailing one.
 */
export function openMenu(x: number, y: number, items: MenuItem[]): void {
  destroy(false);
  const list = tidy(items);
  if (!list.length) return;

  opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  anchor = { x, y };

  const menu = document.createElement("div");
  menu.className = "menu";
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", t("menu.aria"));
  menu.tabIndex = -1;
  document.body.append(menu);
  host = menu;
  fill(list);

  window.addEventListener("pointerdown", onPointerDown, true);
  window.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("wheel", onWheel, { capture: true, passive: true });
  window.addEventListener("blur", onWindowBlur);

  menu.focus({ preventScroll: true });
}

/** Puts a list of entries in the open menu, replacing what was there. */
function fill(list: MenuItem[], title?: string): void {
  const menu = host;
  if (!menu) return;
  menu.replaceChildren();
  entries = [];
  activeIndex = -1;

  let itemId = 0;
  const addRow = (
    label: string,
    opts: { danger?: boolean; shortcut?: string; disabled?: boolean; more?: boolean; back?: boolean },
    run: () => void,
    opens = false,
  ): void => {
    const row = document.createElement("div");
    row.className =
      "menu__item" + (opts.danger ? " menu__item--danger" : "") + (opts.back ? " menu__item--back" : "");
    row.setAttribute("role", "menuitem");
    row.id = `menu-item-${itemId++}`;
    const text = document.createElement("span");
    text.textContent = label;
    row.append(text);
    if (opts.shortcut || opts.more) {
      const kbd = document.createElement("kbd");
      kbd.textContent = opts.more ? "▸" : (opts.shortcut ?? "");
      row.append(kbd);
    }
    if (opts.more) row.setAttribute("aria-haspopup", "menu");
    if (opts.disabled) {
      row.setAttribute("aria-disabled", "true");
    } else {
      const entry: Entry = { el: row, run, opens };
      const index = entries.length;
      entries.push(entry);
      row.addEventListener("click", () => activate(entry));
      row.addEventListener("pointermove", () => setActive(index));
    }
    menu.append(row);
  };

  if (title !== undefined) {
    addRow(`‹ ${t("menu.back")}`, { back: true }, () => goBack(), true);
    const header = document.createElement("div");
    header.className = "menu__header";
    header.textContent = title;
    menu.append(header);
  }

  for (const item of list) {
    if (isSeparator(item)) {
      const sep = document.createElement("div");
      sep.className = "menu__sep";
      sep.setAttribute("role", "separator");
      menu.append(sep);
      continue;
    }
    if (isHeader(item)) {
      const header = document.createElement("div");
      header.className = "menu__header";
      header.textContent = item.header;
      menu.append(header);
      continue;
    }
    if (isGroup(item)) {
      const inner = tidy(item.items);
      if (!inner.length) continue;
      addRow(
        item.label,
        { more: true, disabled: item.disabled },
        () => openGroup(list, title, item.label, inner),
        true,
      );
      continue;
    }
    addRow(item.label, item, item.run);
  }

  place(anchor.x, anchor.y);
}

function openGroup(list: MenuItem[], title: string | undefined, label: string, inner: MenuItem[]): void {
  trail.push({ items: list, title: title ?? "" });
  fill(inner, label);
  setActive(1);
}

function goBack(): boolean {
  const previous = trail.pop();
  if (!previous) return false;
  fill(previous.items, trail.length ? previous.title : undefined);
  setActive(0);
  return true;
}

/** Toglie separatori iniziali, finali e ripetuti. */
function tidy(items: MenuItem[]): MenuItem[] {
  const out: MenuItem[] = [];
  for (const item of items) {
    if (isSeparator(item)) {
      const last = out[out.length - 1];
      if (!last || isSeparator(last)) continue;
      out.push(item);
      continue;
    }
    out.push(item);
  }
  while (out.length) {
    const last = out[out.length - 1];
    if (last && isSeparator(last)) out.pop();
    else break;
  }
  return out;
}

/** Places the menu, keeping it inside the window edges. */
function place(x: number, y: number): void {
  if (!host) return;
  host.style.left = "0px";
  host.style.top = "0px";
  const r = host.getBoundingClientRect();
  const left = Math.max(4, Math.min(x, window.innerWidth - r.width - 8));
  const top = Math.max(4, Math.min(y, window.innerHeight - r.height - 8));
  host.style.left = `${left}px`;
  host.style.top = `${top}px`;
}

function setActive(index: number): void {
  if (!host || !entries.length) return;
  const next = Math.max(0, Math.min(index, entries.length - 1));
  const previous = entries[activeIndex];
  if (previous) previous.el.classList.remove("is-active");
  activeIndex = next;
  const entry = entries[activeIndex];
  if (!entry) return;
  entry.el.classList.add("is-active");
  host.setAttribute("aria-activedescendant", entry.el.id);
  entry.el.scrollIntoView({ block: "nearest" });
}

function move(delta: number): void {
  if (!entries.length) return;
  if (activeIndex < 0) {
    setActive(delta > 0 ? 0 : entries.length - 1);
    return;
  }
  setActive((activeIndex + delta + entries.length) % entries.length);
}

/**
 * The action runs with the menu already closed: if it opens a dialog, focus is
 * free and no element is left hanging on screen.
 */
function activate(entry: Entry): void {
  if (entry.opens) {
    entry.run();
    return;
  }
  closeMenu();
  try {
    entry.run();
  } catch (err) {
    console.error("[harness] a menu action failed", err);
  }
}

/* ---------------- automatic closing ---------------- */

function onPointerDown(ev: PointerEvent): void {
  if (!host) return;
  if (ev.target instanceof Node && host.contains(ev.target)) return;
  closeMenu();
}

function onWheel(ev: WheelEvent): void {
  if (!host) return;
  // the wheel scrolls a long menu from inside; from outside it closes it
  if (ev.target instanceof Node && host.contains(ev.target)) return;
  closeMenu();
}

function onWindowBlur(): void {
  destroy(false);
}

function onKeyDown(ev: KeyboardEvent): void {
  if (!host) return;
  switch (ev.key) {
    case "Escape":
    case "Tab":
      stop(ev);
      closeMenu();
      return;
    case "ArrowDown":
      stop(ev);
      move(1);
      return;
    case "ArrowUp":
      stop(ev);
      move(-1);
      return;
    case "ArrowRight": {
      const entry = entries[activeIndex];
      if (entry?.opens && !entry.el.classList.contains("menu__item--back")) {
        stop(ev);
        activate(entry);
      }
      return;
    }
    case "ArrowLeft":
    case "Backspace":
      if (trail.length) {
        stop(ev);
        goBack();
      } else if (ev.key === "Backspace") closeMenu();
      return;
    case "Home":
      stop(ev);
      setActive(0);
      return;
    case "End":
      stop(ev);
      setActive(entries.length - 1);
      return;
    case "Enter":
    case " ": {
      stop(ev);
      const entry = entries[activeIndex];
      if (entry) activate(entry);
      return;
    }
    default:
      // any other key, modifiers alone aside, leaves the menu and lets the
      // event carry on, so the shortcut acts on a clean state
      if (!MODIFIER_KEYS.has(ev.key)) closeMenu();
      return;
  }
}

const MODIFIER_KEYS = new Set([
  "Shift",
  "Control",
  "Alt",
  "Meta",
  "AltGraph",
  "CapsLock",
  "ContextMenu",
  "Dead",
]);

/** While the menu is open the keys are its own: app shortcuts must not fire. */
function stop(ev: KeyboardEvent): void {
  ev.preventDefault();
  ev.stopPropagation();
}
