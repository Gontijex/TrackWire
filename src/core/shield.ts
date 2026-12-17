import { ownerName } from "./doc";
import type { HarnessDoc, Table } from "./types";

/**
 * Shielded cables: cavities whose wires run inside one screened cable.
 *
 * They are kept on the cavity table, as groups of its cavities, so they follow
 * the connector through a rename and go with it when it is copied. Saying it at
 * one end of a wire is enough for that wire; a circuit that crosses a joint is
 * two wires, and says it once for each.
 */
const key = (endpoint: string): string => endpoint.trim().toLowerCase();

/** Every cavity in a shielded cable, as wires name their ends: `CKP.1`. */
export function shieldedEnds(doc: HarnessDoc): ReadonlySet<string> {
  const ends = new Set<string>();
  for (const table of doc.tables) {
    if (!table.shields) continue;
    const owner = ownerName(doc, table);
    for (const group of table.shields) for (const cavity of group) ends.add(key(`${owner}.${cavity}`));
  }
  return ends;
}

export const isShielded = (ends: ReadonlySet<string>, from: string, to: string): boolean =>
  ends.has(key(from)) || ends.has(key(to));

/** Puts cavities together in a cable of their own, taking them out of any other. */
export function shieldTogether(table: Table, cavities: readonly string[]): void {
  const taken = new Set(cavities);
  const rest = (table.shields ?? []).map((g) => g.filter((c) => !taken.has(c))).filter((g) => g.length);
  table.shields = [...rest, [...cavities]];
}

export function unshield(table: Table, index: number): void {
  table.shields = table.shields?.filter((_, i) => i !== index);
  if (!table.shields?.length) delete table.shields;
}

/** Groups of cavities the table really has, each cavity in one group only. */
export function normalizeShields(raw: unknown, rows: readonly string[][]): string[][] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const free = new Set(rows.map((r) => String(r[0] ?? "")).filter(Boolean));
  const groups: string[][] = [];
  for (const group of raw) {
    if (!Array.isArray(group)) continue;
    const own = group.map(String).filter((c) => free.delete(c));
    if (own.length) groups.push(own);
  }
  return groups.length ? groups : undefined;
}
