import { connectNodes, createJunction, findNode, segmentPath, segmentsOf } from "./doc";
import { snapTo } from "./geometry";
import type { HarnessDoc, HNode, Point } from "./types";

/**
 * Breakouts ready to place: one way in and so many out, at the angles they are
 * usually made at. Once on the sheet it is a node and its branches like any
 * other, so it is moved, joined and bent like any other.
 */
export interface Breakout {
  id: string;
  labelKey: string;
  /** way each branch leaves, in degrees from straight on */
  out: readonly number[];
}

export const BREAKOUTS: readonly Breakout[] = [
  { id: "y", labelKey: "breakout.y", out: [-35, 35] },
  { id: "t", labelKey: "breakout.t", out: [-90, 90] },
  { id: "three", labelKey: "breakout.three", out: [-50, 0, 50] },
  { id: "four", labelKey: "breakout.four", out: [-70, -25, 25, 70] },
  { id: "five", labelKey: "breakout.five", out: [-80, -40, 0, 40, 80] },
];

const ARM = 100;

/**
 * Places a breakout and returns its node. `from` is a branch end to carry on
 * from: the breakout goes on the end itself, pointing on along the branch.
 * Without it the node goes at `at`, with a way in of its own.
 */
export function placeBreakout(
  doc: HarnessDoc,
  breakout: Breakout,
  at: Point,
  snap: boolean,
  from?: string,
): HNode {
  const end = from ? findNode(doc, from) : undefined;
  const node = end ?? createJunction(doc, snapTo(at.x, snap), snapTo(at.y, snap));
  node.finish = "moulded";

  let ahead = 0;
  const arms = [...breakout.out];
  const way = end ? segmentsOf(doc, end.id)[0] : undefined;
  const path = way ? segmentPath(doc, way) : null;
  if (way && path) {
    if (way.b !== node.id) path.reverse();
    const last = path[path.length - 1]!;
    const before = path[path.length - 2]!;
    ahead = Math.atan2(last.y - before.y, last.x - before.x);
  } else arms.unshift(180);

  for (const degrees of arms) {
    const angle = ahead + (degrees * Math.PI) / 180;
    const x = snapTo(node.x + Math.cos(angle) * ARM, snap);
    const y = snapTo(node.y + Math.sin(angle) * ARM, snap);
    const tip = createJunction(doc, x, y);
    const seg = connectNodes(doc, node.id, tip.id);
    if (!seg) continue;
    if (way?.cover) seg.cover = way.cover;
    // in a square drawing a slanted branch is squared off unless it says which
    // way it goes, and a breakout squared off is a staircase
    if (x !== node.x && y !== node.y) seg.points = [{ x: (x + node.x) / 2, y: (y + node.y) / 2 }];
  }
  return node;
}
