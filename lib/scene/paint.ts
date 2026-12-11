/*
 * Color rules shared by the live canvas and the OG renderer: how a solid face
 * is filled under its tiles, the gray tile ramp for plain solids, and the
 * strength of the glow under accent solids and of a plane's translucent fill.
 */

export type RGB = [number, number, number];

export const mix = (a: RGB, b: RGB, t: number): RGB =>
  a.map((v, i) => Math.round(v + (b[i] - v) * t)) as RGB;

/** Gray tile levels for plain solids, as shares of the way from background to foreground. */
export const NEUTRAL = [0.07, 0.13, 0.21, 0.32];

/** Peak opacity of the glow under an accent solid. */
export const GLOW = 0.38;

/** Opacity of a plane's fill, so a layer above shows what's under it, dimmed. */
export const SHEET = 0.78;

/**
 * A solid face's fill, by its tone (0..1, the top of a box brightest): gray
 * for plain faces, its own color for marked ones. On a light background the
 * gray runs the other way, so tops stay lightest, as light falls from above.
 */
export function fill(bg: RGB, fg: RGB, ink: RGB, mark: number, tone: number, light: boolean): RGB {
  if (mark) return mix(bg, ink, light ? 0.18 + tone * 0.42 : 0.1 + tone * 0.32);
  return light
    ? mix(bg, fg, 0.02 + Math.max(0, 0.75 - tone) * 0.16)
    : mix(bg, fg, 0.04 + tone * 0.15);
}
