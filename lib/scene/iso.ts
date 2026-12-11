/*
 * Isometric scene model. Scenes are plain data (parts in painter's order),
 * so the same scene can be drawn live on a canvas or rasterized at build
 * time for Open Graph images. World units: x and y on the ground, z up.
 */

export type V3 = readonly [number, number, number];
export type V2 = [number, number];

/** Animation inputs. `spread` explodes the layers apart, `light` is -1..1. */
export interface SceneState {
  t: number;
  spread: number;
  light: number;
  flow: number;
}

export const REST: SceneState = { t: 0, spread: 0, light: 0, flow: 0 };

export interface Box {
  x: number;
  y: number;
  z: number;
  a: number;
  b: number;
  h: number;
  left: V3[];
  right: V3[];
  top: V3[];
}

export type Part =
  | {
      kind: "plane";
      pts: V3[];
      v: number;
      grid?: number;
      drops?: { at: [number, number][]; from: number };
      window?: boolean;
      handles?: boolean;
      dashed?: boolean;
      rows?: { lengths: number[]; accentRow?: number };
      /** Thickness below a level plate, in world units; 0 for a bare sheet. Defaults by size. */
      slab?: number;
    }
  | {
      kind: "box";
      box: Box;
      accent?: boolean;
      /** Accent outline over a plain fill, so a small accent doesn't dither to a block of hot tiles. */
      soft?: boolean;
      /** Red, for something gone wrong (a blocked card). */
      warn?: boolean;
      /** Green, for something that passed (an approval). */
      good?: boolean;
      /** Orange, for a character that should read as warm (the reviewer bot). */
      orange?: boolean;
      small?: boolean;
      slots?: boolean;
      vents?: boolean;
      handles?: boolean;
      ghost?: boolean;
    }
  /** `rt` tapers the top rim (a bucket when wider than `r`). */
  | {
      kind: "cyl";
      cx: number;
      cy: number;
      z: number;
      r: number;
      h: number;
      rt?: number;
      accent?: boolean;
      soft?: boolean;
      warn?: boolean;
      good?: boolean;
    }
  | { kind: "cable"; pts: V3[]; speed: number; accent?: boolean }
  /** `good` inks it green, for something that passed (an approval); `warn` red. */
  | {
      kind: "line";
      a: V3;
      b: V3;
      alpha?: number;
      dashed?: boolean;
      accent?: boolean;
      good?: boolean;
      warn?: boolean;
    }
  | { kind: "label"; at: V3; text: string; dx: number; dy: number; accent?: boolean }
  /**
   * A flat card in the frame's right corner (lower by default), not on the iso
   * grid: lines of instrument text. `fit` lists the widest values it will ever
   * show, so it keeps one width.
   */
  | { kind: "note"; lines: NoteLine[]; fit?: string[]; top?: boolean };

/** A line on a note: a name, a right-aligned value, and a rule above it to set off a total. */
export interface NoteLine {
  text: string;
  value?: string;
  accent?: boolean;
  /** Red, for a line that's gone wrong (over budget). */
  warn?: boolean;
  /** Green, for a line that's fine (operational). */
  good?: boolean;
  rule?: boolean;
}

export interface Scene {
  parts: Part[];
  /** Points the drawing must contain; used to fit the projection. */
  ext: V3[];
  /** Construction lines that run off the edge of the frame. */
  axes: [V3, V3][];
}

export type SceneFn = (s: SceneState) => Scene;

const COS = Math.cos(Math.PI / 6);
const raw = ([x, y, z]: V3): V2 => [(x - y) * COS, (x + y) * 0.5 - z];

export interface Projector {
  (p: V3): V2;
  /** Pixels (or cells) per world unit. */
  sc: number;
}

/**
 * Fit `ext` into a w×h surface. The default layout centers the scene; the
 * wide layout (feature heroes) parks it right of center so a title can sit
 * on the left.
 */
export function project(ext: V3[], w: number, h: number, wide = false): Projector {
  const pts = ext.map(raw);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const sc = wide
    ? Math.min((w * 0.5) / (maxX - minX), (h * 0.84) / (maxY - minY))
    : Math.min((w * 0.88) / (maxX - minX), (h * 0.88) / (maxY - minY));
  const ox = (wide ? w * 0.68 : w / 2) - ((minX + maxX) / 2) * sc;
  const oy = h / 2 - ((minY + maxY) / 2) * sc;
  const P = ((p: V3) => {
    const [x, y] = raw(p);
    return [x * sc + ox, y * sc + oy] as V2;
  }) as Projector;
  P.sc = sc;
  return P;
}

export const quad = (x: number, y: number, z: number, a: number, b: number): V3[] => [
  [x, y, z],
  [x + a, y, z],
  [x + a, y + b, z],
  [x, y + b, z],
];

export function box(x: number, y: number, z: number, a: number, b: number, h: number): Box {
  return {
    x,
    y,
    z,
    a,
    b,
    h,
    left: [
      [x, y + b, z],
      [x + a, y + b, z],
      [x + a, y + b, z + h],
      [x, y + b, z + h],
    ],
    right: [
      [x + a, y, z],
      [x + a, y + b, z],
      [x + a, y + b, z + h],
      [x + a, y, z + h],
    ],
    top: quad(x, y, z + h, a, b),
  };
}

/**
 * The two visible edges of a level, axis-aligned plate: its near-left (+y) and
 * near-right (+x) sides, `d` deep. Null for anything else (a tilted or
 * irregular plane), which stays a bare sheet.
 */
export function slabSides(pts: V3[], slab?: number): { left: V3[]; right: V3[] } | null {
  if (pts.length !== 4) return null;
  const z = pts[0][2];
  if (pts.some((p) => Math.abs(p[2] - z) > 1e-6)) return null;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  // Axis-aligned: every corner sits on the bounding rectangle's corners.
  if (!pts.every((p) => (p[0] === x0 || p[0] === x1) && (p[1] === y0 || p[1] === y1))) return null;
  const d = slab ?? Math.min(0.35, Math.max(0.06, 0.025 * Math.max(x1 - x0, y1 - y0)));
  if (d <= 0) return null;
  return {
    left: [
      [x0, y1, z - d],
      [x1, y1, z - d],
      [x1, y1, z],
      [x0, y1, z],
    ],
    right: [
      [x1, y0, z - d],
      [x1, y1, z - d],
      [x1, y1, z],
      [x1, y0, z],
    ],
  };
}

export function circle(
  cx: number,
  cy: number,
  z: number,
  r: number,
  a0 = 0,
  a1 = Math.PI * 2,
  n = 40,
): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = a0 + ((a1 - a0) * i) / n;
    out.push([cx + r * Math.cos(t), cy + r * Math.sin(t), z]);
  }
  return out;
}

/** The silhouette of a cylinder's visible side, between its two rims. */
export const CYL_FRONT: [number, number] = [-Math.PI / 4, (Math.PI * 3) / 4];

export function cylSide(c: {
  cx: number;
  cy: number;
  z: number;
  r: number;
  h: number;
  rt?: number;
}): V3[] {
  const [f0, f1] = CYL_FRONT;
  return [
    ...circle(c.cx, c.cy, c.z, c.r, f0, f1),
    ...circle(c.cx, c.cy, c.z + c.h, c.rt ?? c.r, f1, f0),
  ];
}
