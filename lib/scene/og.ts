import { project, REST, type Scene } from "./iso";
import { GAP, GOOD, HOT, LEVELS, ORANGE, WARN, glows, solids, tiles } from "./raster";
import { sceneAt, type SceneName } from "./scenes";
import { GLOW, NEUTRAL, SHEET, fill, mix } from "./paint";
import { walk, type Ink, type Pen } from "./walk";

/*
 * Static SVG rendering of a scene for Open Graph images (build time, no DOM).
 * Tiles come from the same tile geometry as the live canvas; line work is
 * rasterized into a fine "ink" grid with the same painter's-order occlusion,
 * then emitted as a handful of <path> elements (one per color and opacity).
 */

export const OG_COLORS = {
  bg: "#0a0c0c",
  fg: "#e6ece9",
  dim: "#84908e",
  acc: "#00d1ca",
  warn: "#ff5d52",
  good: "#74c288",
  orange: "#d97757",
};

type RGB = [number, number, number];
const rgb = (h: string): RGB => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const hex = (c: RGB) => `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;

function render(scene: Scene, width: number, height: number, pitch: number, wide: boolean): string {
  const C = OG_COLORS;
  const bg = rgb(C.bg);
  const acc = rgb(C.acc);
  const fg = rgb(C.fg);
  const ramp = [0.14, 0.3, 0.55, 0.85].map((t) => hex(mix(bg, acc, t)));
  const gray = NEUTRAL.map((t) => hex(mix(bg, fg, t)));
  const hot = hex(mix(acc, [255, 255, 255], 0.35));
  const P = project(scene.ext, width, height, wide);

  // Glow under accent solids, then each solid face filled whole: a surface
  // in its tone, which the tiles then texture.
  const defs: string[] = [];
  const under: string[] = [];
  glows(scene, P).forEach((g, i) => {
    defs.push(
      `<radialGradient id="g${i}" cx="${g.x.toFixed(1)}" cy="${g.y.toFixed(1)}" r="${g.r.toFixed(1)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.acc}" stop-opacity="${GLOW}"/><stop offset="1" stop-color="${C.acc}" stop-opacity="0"/></radialGradient>`,
    );
    under.push(
      `<circle cx="${g.x.toFixed(1)}" cy="${g.y.toFixed(1)}" r="${g.r.toFixed(1)}" fill="url(#g${i})"/>`,
    );
  });
  const markColor = [fg, acc, rgb(C.warn), rgb(C.good), rgb(C.orange)];
  for (const s of solids(scene, P, 0)) {
    const c = hex(fill(bg, fg, markColor[s.mark], s.mark, s.tone, false));
    const dd = s.pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
    under.push(`<path fill="${c}"${s.sheet ? ` fill-opacity="${SHEET}"` : ""} d="${dd}Z"/>`);
  }

  // Tiles: teal for the haze and accent faces, gray for plain solids.
  const tilePaths = Array.from({ length: ORANGE + 1 }, () => [] as string[]);
  const grayPaths = Array.from({ length: LEVELS + 1 }, () => [] as string[]);
  for (const t of tiles(scene, P, width, height, {
    pitch,
    gap: pitch * GAP,
    px: 1,
    light: 0,
    wide,
  })) {
    // Absolute move, then relative steps on a 0.1 grid: short numbers, no drift.
    const q = t.pts.map(([x, y]) => [Math.round(x * 10), Math.round(y * 10)]);
    const f = (v: number) => {
      const s = String(v / 10);
      return s.startsWith("0.") ? s.slice(1) : s.startsWith("-0.") ? "-" + s.slice(2) : s;
    };
    let d = `M${f(q[0][0])} ${f(q[0][1])}l`;
    for (let i = 1; i < q.length; i++) {
      const dx = f(q[i][0] - q[i - 1][0]);
      const dy = f(q[i][1] - q[i - 1][1]);
      d += `${i > 1 && !dx.startsWith("-") ? " " : ""}${dx}${dy.startsWith("-") ? "" : " "}${dy}`;
    }
    (t.mark === 0 && !t.haze && t.lv <= LEVELS ? grayPaths : tilePaths)[t.lv].push(d + "z");
  }

  // Line work as vectors, like the canvas: stroked, anti-aliased, on its own
  // layer. Occlusion erases only what's drawn so far, so each solid face
  // wraps everything before it in a mask that cuts the face out.
  const inkColor: Record<Ink, string> = {
    fg: C.fg,
    dim: C.dim,
    acc: C.acc,
    warn: C.warn,
    good: C.good,
    orange: C.orange,
  };
  const n = (v: number) => +v.toFixed(1);
  const d = (pts: [number, number][], close: boolean) =>
    pts.map(([x, y], i) => `${i ? "L" : "M"}${n(x)} ${n(y)}`).join("") + (close ? "Z" : "");
  const masks: string[] = [];
  let lines = "";
  const pen: Pen = {
    occlude(pts, a) {
      const id = `o${masks.length}`;
      masks.push(
        `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="#fff"/><path d="${d(pts, true)}" fill="#000" fill-opacity="${a}"/></mask>`,
      );
      lines = `<g mask="url(#${id})">${lines}</g>`;
    },
    path(pts, o) {
      const dash = o.dash ? ` stroke-dasharray="1.5 4"` : "";
      lines += `<path d="${d(pts, o.close ?? true)}" fill="none" stroke="${inkColor[o.ink]}" stroke-opacity="${o.alpha}" stroke-width="${o.width ?? 1}"${dash}/>`;
    },
    dot(x, y, ink, sz = 2) {
      const r = sz / 2;
      lines += `<rect x="${n(x - r)}" y="${n(y - r)}" width="${sz}" height="${sz}" fill="${inkColor[ink]}" fill-opacity="0.95"/>`;
    },
    handle(x, y) {
      const r = 2.6;
      lines += `<rect x="${n(x - r)}" y="${n(y - r)}" width="${r * 2}" height="${r * 2}" fill="${C.bg}" stroke="${C.fg}" stroke-width="1"/>`;
    },
  };
  walk(scene, P, pen, REST);

  const parts: string[] = [`<rect width="${width}" height="${height}" fill="${C.bg}"/>`, ...under];
  for (let k = 1; k <= LEVELS; k++) {
    if (tilePaths[k].length)
      parts.push(`<path fill="${ramp[k - 1]}" d="${tilePaths[k].join("")}"/>`);
    if (grayPaths[k].length)
      parts.push(`<path fill="${gray[k - 1]}" d="${grayPaths[k].join("")}"/>`);
  }
  if (tilePaths[HOT].length) parts.push(`<path fill="${hot}" d="${tilePaths[HOT].join("")}"/>`);
  if (tilePaths[WARN].length)
    parts.push(`<path fill="${C.warn}" fill-opacity="0.85" d="${tilePaths[WARN].join("")}"/>`);
  if (tilePaths[GOOD].length)
    parts.push(`<path fill="${C.good}" fill-opacity="0.85" d="${tilePaths[GOOD].join("")}"/>`);
  if (tilePaths[ORANGE].length)
    parts.push(`<path fill="${C.orange}" fill-opacity="0.85" d="${tilePaths[ORANGE].join("")}"/>`);
  parts.push(lines);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs>${defs.join("")}${masks.join("")}</defs>${parts.join("")}</svg>`;
}

const dataUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

/** A scene as an SVG data URI, for use as an <img> inside ImageResponse. */
export function sceneImage(
  name: SceneName,
  width: number,
  height: number,
  opts: { pitch?: number; wide?: boolean } = {},
) {
  return dataUri(render(sceneAt(name, REST), width, height, opts.pitch ?? 6, opts.wide ?? false));
}

/** Just the sparse dithered field, no drawing: texture for text-only cards. */
export function fieldImage(width: number, height: number, pitch = 6) {
  const empty: Scene = {
    parts: [],
    ext: [
      [0, 0, 0],
      [12, 12, 0],
    ] as Scene["ext"],
    axes: [],
  };
  return dataUri(render(empty, width, height, pitch, true));
}
