/**
 * A network grown along the edges of a pointy-top hexagon grid, the way the
 * logo stands. The same seed always grows the same one, so it's drawn on the
 * server and every page can have its own.
 */

/** A hexagon's side, in px. */
export const SIDE = 26;
const HALF_WIDTH = (Math.sqrt(3) / 2) * SIDE;

/** Every corner sits on a grid of half-widths across and half-sides down. */
type Corner = { i: number; j: number; down: boolean };

export interface HexNode {
  x: number;
  y: number;
  r: number;
  filled: boolean;
}

export interface HexNetwork {
  branches: string;
  routes: string[];
  nodes: HexNode[];
}

const round = (n: number) => Math.round(n * 10) / 10;
const x = (c: Corner) => round(c.i * HALF_WIDTH);
const y = (c: Corner) => round((c.j * SIDE) / 2);
const key = (c: Corner) => `${c.i},${c.j}`;

/** The three corners an edge away. Each corner points the opposite way to its neighbors. */
function neighbors({ i, j, down }: Corner): Corner[] {
  const way = down ? 1 : -1;
  return [
    { i: i + 1, j: j - way, down: !down },
    { i: i - 1, j: j - way, down: !down },
    { i, j: j + 2 * way, down: !down },
  ];
}

const cornerNear = (px: number, py: number): Corner => {
  const row = Math.round((py / (SIDE / 2) - 2) / 3);
  const odd = Math.abs(row % 2);
  return { i: 2 * Math.round((px / HALF_WIDTH - odd) / 2) + odd, j: 2 + 3 * row, down: true };
};

/** A seeded random number generator (mulberry32 over an FNV-1a hash). */
function randomFrom(seed: string): () => number {
  let h = 2166136261;
  for (const char of seed) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hexNetwork(seed: string, width: number, height: number): HexNetwork {
  const random = randomFrom(seed);
  const used = new Set<string>();
  const nodes: HexNode[] = [];
  let branches = "";

  // Clusters, denser to the right, where a header has no text.
  for (let n = 0; n < 20; n++) {
    const start = cornerNear(width * (1 - 0.95 * random() ** 2.2), height * random());
    if (used.has(key(start))) continue;
    used.add(key(start));
    const tips = [start];
    const size = 10 + random() * 26;
    for (let grown = 0; grown < size && tips.length > 0;) {
      // Mostly from the newest corner, so branches run before they fork.
      const at = random() < 0.65 ? tips.length - 1 : Math.floor(random() * tips.length);
      const open = neighbors(tips[at]).filter((c) => !used.has(key(c)));
      if (open.length === 0) {
        tips.splice(at, 1);
        continue;
      }
      const next = open[Math.floor(random() * open.length)];
      branches += `M${x(tips[at])} ${y(tips[at])}L${x(next)} ${y(next)}`;
      used.add(key(next));
      tips.push(next);
      grown++;
      if (random() < 0.6) {
        nodes.push({ x: x(next), y: y(next), r: 2.5 + random() ** 2 * 6, filled: random() < 0.3 });
      }
    }
  }

  // Long routes across the whole width, for the traffic.
  const routes = [0.2, 0.5, 0.8].map((lane) => {
    let at = cornerNear(-SIDE, height * (lane + (random() - 0.5) * 0.15));
    let d = `M${x(at)} ${y(at)}`;
    while (x(at) < width + SIDE) {
      const ahead = neighbors(at).filter((c) => c.i > at.i);
      const turn = neighbors(at).find((c) => c.i === at.i)!;
      const inside = y(turn) > SIDE && y(turn) < height - SIDE;
      // A turn up or down is followed by a step right, so a route never doubles back.
      if (inside && random() < 0.4) {
        d += `L${x(turn)} ${y(turn)}`;
        at = turn;
        const right = neighbors(at).find((c) => c.i > at.i)!;
        d += `L${x(right)} ${y(right)}`;
        at = right;
      } else {
        at = ahead[0];
        d += `L${x(at)} ${y(at)}`;
      }
    }
    return d;
  });

  return { branches, routes, nodes };
}

/** A pointy-top hexagon around a point. */
export function hexagon(cx: number, cy: number, r: number): string {
  const w = round((Math.sqrt(3) / 2) * r);
  const h = round(r / 2);
  const side = round(r);
  return `M${cx} ${round(cy - r)}l${w} ${h}v${side}l${-w} ${h}l${-w} ${-h}v${-side}z`;
}

/** One repeat of the plain grid, as an SVG pattern tile. */
export const gridTile = {
  width: 2 * HALF_WIDTH,
  height: 3 * SIDE,
  d: [
    `M${HALF_WIDTH} 0V${SIDE / 2}L0 ${SIDE}V${2 * SIDE}L${HALF_WIDTH} ${2.5 * SIDE}V${3 * SIDE}`,
    `M${HALF_WIDTH} ${SIDE / 2}L${2 * HALF_WIDTH} ${SIDE}V${2 * SIDE}L${HALF_WIDTH} ${2.5 * SIDE}`,
  ].join(""),
};
