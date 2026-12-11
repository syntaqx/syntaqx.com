"use client";

import { useEffect, useRef } from "react";
import { project, type SceneState, type V2 } from "@/lib/scene/iso";
import { GLOW, NEUTRAL, SHEET, fill, mix, type RGB } from "@/lib/scene/paint";
import { GAP, GOOD, HOT, LEVELS, ORANGE, WARN, glows, solids, tiles } from "@/lib/scene/raster";
import { sceneAt, type SceneName } from "@/lib/scene/scenes";
import { walk, type Ink, type Pen } from "@/lib/scene/walk";
import { cn } from "@/lib/cn";

/*
 * Live isometric art: tonal teal tiles (ordered-dithered between four tints,
 * drawn as separate cells with a gap) under crisp vector line work. Hover
 * pulls the layers apart, pointer position relights it. One shared ticker
 * drives every visible instance at 30fps.
 */

interface Props {
  scene: SceneName;
  /**
   * Wide layout parks the drawing right of center, for feature heroes. Only
   * from the sm breakpoint up, where the title overlays the art; on phones
   * the title sits below, so the drawing centers and uses the full width.
   */
  wide?: boolean;
  /** Tile pitch in CSS px. */
  grain?: number;
  className?: string;
  label: string;
  /** One resting frame: no ticker, no hover. For covers of books not written yet. */
  still?: boolean;
}

const parse = (s: string): RGB => {
  const v = s.trim();
  const n = parseInt(v.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const css = (c: RGB, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

function palette() {
  const cs = getComputedStyle(document.documentElement);
  const bg = parse(cs.getPropertyValue("--background"));
  const acc = parse(cs.getPropertyValue("--primary"));
  const light = (bg[0] + bg[1] + bg[2]) / 3 > 128;
  const fg = parse(cs.getPropertyValue("--foreground"));
  return {
    bg,
    acc,
    fg,
    light,
    gray: NEUTRAL.map((t) => mix(bg, fg, light ? t * 0.7 : t)),
    dim: parse(cs.getPropertyValue("--muted-foreground")),
    ramp: [0.14, 0.3, 0.55, 0.85].map((t) => mix(bg, acc, light ? t * 0.8 : t)),
    hot: mix(acc, light ? bg : [255, 255, 255], 0.35),
    warn: (light ? [196, 55, 47] : [255, 93, 82]) as RGB,
    good: (light ? [52, 128, 70] : [116, 194, 136]) as RGB,
    orange: (light ? [190, 92, 60] : [217, 119, 87]) as RGB,
    inst: cs.getPropertyValue("--font-michroma").trim() || "sans-serif",
  };
}

function canvasPen(
  ctx: CanvasRenderingContext2D,
  pal: ReturnType<typeof palette>,
  dpr: number,
  W: number,
  H: number,
  /** Where each note card landed, in device pixels, so the edge mask can leave it whole. */
  onNote?: (rect: { x: number; y: number; w: number; h: number }) => void,
): Pen {
  const lw = Math.max(1, dpr * 0.9);
  /** Label boxes drawn so far this frame, so later labels can avoid them. */
  const placed: { x: number; y: number; w: number; h: number }[] = [];
  const ink = (k: Ink) =>
    k === "acc"
      ? pal.acc
      : k === "warn"
        ? pal.warn
        : k === "good"
          ? pal.good
          : k === "orange"
            ? pal.orange
            : k === "dim"
              ? pal.dim
              : pal.fg;
  const trace = (pts: V2[], close: boolean) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    if (close) ctx.closePath();
  };
  return {
    occlude(pts, alpha) {
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.globalAlpha = alpha;
      trace(pts, true);
      ctx.fill();
      ctx.restore();
    },
    path(pts, o) {
      trace(pts, o.close ?? true);
      ctx.setLineDash(o.dash ? [1.5 * dpr, 4 * dpr] : []);
      ctx.strokeStyle = css(ink(o.ink), o.alpha);
      ctx.lineWidth = lw * (o.width ?? 1);
      ctx.stroke();
      ctx.setLineDash([]);
    },
    dot(x, y, k, size = 2) {
      const r = (size / 2) * dpr;
      ctx.fillStyle = css(ink(k), 0.95);
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    },
    handle(x, y) {
      const r = 2.6 * dpr;
      ctx.fillStyle = css(pal.bg);
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.strokeStyle = css(pal.fg);
      ctx.lineWidth = lw;
      ctx.strokeRect(x - r, y - r, r * 2, r * 2);
    },
    label([x0, y0], [x1, yWant], text, accent) {
      const right = x1 >= x0;
      ctx.font = `${8.5 * dpr}px ${pal.inst}`;
      ctx.letterSpacing = `${1.4 * dpr}px`;
      const t = text.toUpperCase();
      const tw = ctx.measureText(t).width;
      // Keep the text inside the radial edge mask (closest-side ellipse,
      // solid to 86%, then fading), or it vanishes on narrow screens.
      const k = 0.9;
      const place = (y: number) => {
        const dy = Math.abs(y - H / 2);
        const hw = k * (W / 2) * Math.sqrt(Math.max(0, 1 - (dy / ((k * H) / 2)) ** 2));
        const x = Math.max(
          W / 2 - hw,
          Math.min(W / 2 + hw - tw, right ? x1 + 14 * dpr : x1 - 14 * dpr - tw),
        );
        return { x: x - 7 * dpr, y: y - 8.5 * dpr, w: tw + 14 * dpr, h: 17 * dpr };
      };
      // The text is a fixed size while the scene scales with the frame, so on
      // a phone labels can land on each other: step this one up or down, a
      // line at a time, to the nearest clear spot.
      const clear = (b: ReturnType<typeof place>) =>
        b.y >= 0 &&
        b.y + b.h <= H &&
        placed.every(
          (p) => b.x >= p.x + p.w || p.x >= b.x + b.w || b.y >= p.y + p.h || p.y >= b.y + b.h,
        );
      const step = 20 * dpr;
      let y1 = yWant;
      for (const n of [0, -1, 1, -2, 2, -3, 3]) {
        if (clear(place(yWant + n * step))) {
          y1 = yWant + n * step;
          break;
        }
      }
      const box = place(y1);
      placed.push(box);
      // A leader from a dot on the part to the pill's near edge, then the
      // pill: filled teal for the accent part, a dark chip with a hairline
      // for the rest.
      ctx.strokeStyle = css(accent ? pal.acc : pal.dim, 0.9);
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.lineTo(right ? box.x : box.x + box.w, y1);
      ctx.stroke();
      ctx.fillStyle = css(accent ? pal.acc : pal.dim);
      ctx.beginPath();
      ctx.arc(x0, y0, 2 * dpr, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(box.x, box.y, box.w, box.h, box.h / 2);
      ctx.fillStyle = accent ? css(pal.acc) : css(pal.bg, 0.94);
      ctx.fill();
      if (!accent) {
        ctx.strokeStyle = css(pal.dim, 0.75);
        ctx.stroke();
      }
      ctx.fillStyle = accent ? css(pal.bg) : css(pal.fg, 0.95);
      ctx.fillText(t, box.x + 7 * dpr, y1 + 3.2 * dpr);
      ctx.letterSpacing = "0px";
    },
    note(lines, fit, top) {
      // Too narrow for a card beside the drawing: it would cover it.
      if (W / dpr < 640) return;
      ctx.font = `${8 * dpr}px ${pal.inst}`;
      ctx.letterSpacing = `${1.2 * dpr}px`;
      const rows = lines.map((l) => ({
        ...l,
        t: l.text.toUpperCase(),
        v: (l.value ?? "").toUpperCase(),
      }));
      const pad = 7 * dpr;
      const lh = 12.5 * dpr;
      const gap = 16 * dpr;
      const tw = Math.max(...rows.map((r) => ctx.measureText(r.t).width));
      // a fixed width for the values, so the card doesn't resize as they grow
      const vw = Math.max(
        ...[...(fit ?? []), ...rows.map((r) => r.v)].map(
          (v) => ctx.measureText(v.toUpperCase()).width,
        ),
      );
      const cw = tw + gap + vw + pad * 2;
      const ch = rows.length * lh + pad * 1.5;
      // A right corner of the frame; the edge mask leaves this rectangle whole.
      const m = 12 * dpr;
      const x = W - cw - m;
      const y = top ? m : H - ch - m;
      onNote?.({ x, y, w: cw, h: ch });
      ctx.fillStyle = css(pal.bg, 0.92);
      ctx.fillRect(x, y, cw, ch);
      ctx.strokeStyle = css(pal.dim, 0.9);
      ctx.lineWidth = lw;
      ctx.strokeRect(x, y, cw, ch);
      rows.forEach((r, i) => {
        const base = y + pad + lh * i + 8 * dpr;
        if (r.rule) {
          ctx.strokeStyle = css(pal.dim, 0.6);
          ctx.beginPath();
          ctx.moveTo(x + pad, base - 9.5 * dpr);
          ctx.lineTo(x + cw - pad, base - 9.5 * dpr);
          ctx.stroke();
        }
        ctx.fillStyle = css(
          r.warn ? pal.warn : r.good ? pal.good : r.accent ? pal.acc : r.rule ? pal.fg : pal.dim,
          0.95,
        );
        ctx.fillText(r.t, x + pad, base);
        ctx.fillStyle = css(
          r.warn ? pal.warn : r.good ? pal.good : r.accent ? pal.acc : pal.fg,
          0.95,
        );
        ctx.fillText(r.v, x + cw - pad - ctx.measureText(r.v).width, base);
      });
      ctx.letterSpacing = "0px";
    },
    packet(pts, at) {
      const lens = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
      const total = lens.reduce((a, b) => a + b, 0);
      if (!total) return;
      let d = at * total;
      let i = 0;
      while (i < lens.length - 1 && d > lens[i]) d -= lens[i++];
      const t = lens[i] ? d / lens[i] : 0;
      const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t;
      const y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
      const r = 2.2 * dpr;
      ctx.fillStyle = css(pal.acc);
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    },
  };
}

interface Actor {
  draw(): void;
  st: SceneState & { target: number; lightT: number; visible: boolean };
}

const actors = new Set<Actor>();
let running = false;
let reduce = false;

function tick(now: number, last: { t: number; prev: number }) {
  if (!actors.size) {
    running = false;
    return;
  }
  // Some browsers (privacy extensions, bots) patch rAF and pass no timestamp;
  // a NaN clock indexes every scene out of bounds.
  requestAnimationFrame(() => tick(performance.now(), last));
  if (now - last.t < 1000 / 30) return;
  const dt = Math.min(0.1, (now - last.prev) / 1000);
  last.t = now;
  last.prev = now;
  for (const a of actors) {
    if (!a.st.visible) continue;
    const s = a.st;
    s.t = now / 1000;
    s.spread += (s.target - s.spread) * 0.12;
    s.light += (s.lightT - s.light) * 0.15;
    s.flow += dt * (1 + s.spread * 2.5);
    a.draw();
  }
}

export function SceneArt({
  scene,
  wide = false,
  grain = 5,
  className,
  label,
  still = false,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Touch screens can't hover to pull the layers apart, so rest part-open.
    const rest = !still && matchMedia("(hover: none)").matches ? 0.6 : 0;
    const layer = document.createElement("canvas");
    const lctx = layer.getContext("2d")!;

    const st: Actor["st"] = {
      t: 0,
      spread: rest,
      light: 0,
      flow: 0,
      target: rest,
      lightT: 0,
      visible: true,
    };

    let noteKey = "";
    const draw = () => {
      const W = canvas.width;
      const H = canvas.height;
      if (!W || !H) return;
      const cw = canvas.clientWidth;
      const dpr = W / cw;
      const pal = palette();
      const data = sceneAt(scene, st);
      const park = wide && cw >= 640;

      // Tiles: one per `grain` CSS px, laid on each face's own grid.
      const P = project(data.ext, W, H, park);
      const ts = tiles(data, P, W, H, {
        pitch: grain * dpr,
        gap: grain * GAP * dpr,
        px: dpr,
        light: st.light,
        twinkle: reduce ? 0 : Math.floor(st.t * 2),
        wide: park,
      });
      ctx.fillStyle = css(pal.bg);
      ctx.fillRect(0, 0, W, H);

      // A glow under each accent solid, then every solid face filled whole,
      // in its tone, for the tiles to texture.
      for (const g of glows(data, P)) {
        const grad = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.r);
        grad.addColorStop(0, css(pal.acc, pal.light ? GLOW * 1.2 : GLOW));
        grad.addColorStop(1, css(pal.acc, 0));
        ctx.fillStyle = grad;
        ctx.fillRect(g.x - g.r, g.y - g.r, g.r * 2, g.r * 2);
      }
      const inks = [pal.fg, pal.acc, pal.warn, pal.good, pal.orange];
      for (const f of solids(data, P, st.light)) {
        ctx.beginPath();
        f.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fillStyle = css(
          fill(pal.bg, pal.fg, inks[f.mark], f.mark, f.tone, pal.light),
          f.sheet ? SHEET : 1,
        );
        ctx.fill();
      }

      // Tiles: teal for the haze and accent faces, gray for plain solids.
      const paths = Array.from({ length: ORANGE + 1 }, () => new Path2D());
      const grays = Array.from({ length: LEVELS + 1 }, () => new Path2D());
      for (const { pts, lv, mark, haze } of ts) {
        const p = mark === 0 && !haze && lv <= LEVELS ? grays[lv] : paths[lv];
        pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
        p.closePath();
      }
      for (let k = 1; k <= LEVELS; k++) {
        ctx.fillStyle = css(pal.ramp[k - 1]);
        ctx.fill(paths[k]);
        ctx.fillStyle = css(pal.gray[k - 1]);
        ctx.fill(grays[k]);
      }
      ctx.fillStyle = css(pal.hot);
      ctx.fill(paths[HOT]);
      ctx.fillStyle = css(pal.warn, 0.85);
      ctx.fill(paths[WARN]);
      ctx.fillStyle = css(pal.good, 0.85);
      ctx.fill(paths[GOOD]);
      ctx.fillStyle = css(pal.orange, 0.85);
      ctx.fill(paths[ORANGE]);

      // Lines on their own layer, so occlusion only erases line work.
      if (layer.width !== W || layer.height !== H) {
        layer.width = W;
        layer.height = H;
      }
      lctx.clearRect(0, 0, W, H);
      const notes: { x: number; y: number; w: number; h: number }[] = [];
      walk(
        data,
        P,
        canvasPen(lctx, pal, dpr, W, H, (r) => notes.push(r)),
        st,
      );
      ctx.drawImage(layer, 0, 0);

      // Note cards sit outside the radial edge mask, so add each one's
      // rectangle to the mask as another solid layer. Only touch styles on
      // change.
      const ns = notes.map((n) => ({
        x: Math.round(n.x / dpr),
        y: Math.round(n.y / dpr),
        w: Math.round(n.w / dpr) + 2,
        h: Math.round(n.h / dpr) + 2,
      }));
      const key = ns.map((n) => `${n.x},${n.y},${n.w},${n.h}`).join(";");
      if (key !== noteKey) {
        noteKey = key;
        for (const pre of ["", "-webkit-"]) {
          if (ns.length) {
            canvas.style.setProperty(
              `${pre}mask-image`,
              [
                "radial-gradient(closest-side, black 86%, transparent)",
                ...ns.map(() => "linear-gradient(black, black)"),
              ].join(", "),
            );
            canvas.style.setProperty(
              `${pre}mask-size`,
              ["100% 100%", ...ns.map((n) => `${n.w}px ${n.h}px`)].join(", "),
            );
            canvas.style.setProperty(
              `${pre}mask-position`,
              ["center", ...ns.map((n) => `${n.x - 1}px ${n.y - 1}px`)].join(", "),
            );
            canvas.style.setProperty(`${pre}mask-repeat`, "no-repeat");
          } else {
            for (const prop of ["mask-image", "mask-size", "mask-position", "mask-repeat"])
              canvas.style.removeProperty(pre + prop);
          }
        }
      }
    };

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      draw();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const io = new IntersectionObserver(([e]) => {
      st.visible = e.isIntersecting;
    });
    io.observe(canvas);

    const enter = () => {
      st.target = 1;
      if (reduce) draw();
    };
    const leave = () => {
      st.target = rest;
      st.lightT = 0;
      if (reduce) draw();
    };
    const move = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      st.lightT = ((e.clientX - r.left) / r.width) * 2 - 1;
      if (reduce) {
        st.light = st.lightT;
        draw();
      }
    };
    if (!still) {
      host.addEventListener("pointerenter", enter);
      host.addEventListener("pointerleave", leave);
      host.addEventListener("pointermove", move);
    }

    // Redraw when the theme flips (class on <html>) or fonts finish loading.
    const mo = new MutationObserver(draw);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    document.fonts?.ready.then(draw);

    const actor: Actor = { draw, st };
    if (!reduce && !still) {
      actors.add(actor);
      if (!running) {
        running = true;
        const now = performance.now();
        requestAnimationFrame(() => tick(performance.now(), { t: 0, prev: now }));
      }
    }

    return () => {
      for (const pre of ["", "-webkit-"])
        for (const prop of ["mask-image", "mask-size", "mask-position", "mask-repeat"])
          canvas.style.removeProperty(pre + prop);
      actors.delete(actor);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      host.removeEventListener("pointerenter", enter);
      host.removeEventListener("pointerleave", leave);
      host.removeEventListener("pointermove", move);
    };
  }, [scene, wide, grain, still]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label}
      className={cn(
        "block w-full mask-[radial-gradient(closest-side,black_86%,transparent)]",
        className,
      )}
    />
  );
}
