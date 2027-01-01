import { describe, expect, it } from "vitest";
import { visibleRange } from "./visible-range";

const list = { rowHeight: 40, height: 400, count: 1000, overscan: 5 };

describe("visibleRange()", () => {
  it("draws the rows in view plus the overscan", () => {
    expect(visibleRange(4000, list)).toEqual({ start: 95, end: 115 });
  });

  it("includes both partly visible rows", () => {
    expect(visibleRange(4020, list)).toEqual({ start: 95, end: 116 });
  });

  it("stays in bounds when the scroll bounces past either end", () => {
    expect(visibleRange(-120, list)).toEqual({ start: 0, end: 15 });
    expect(visibleRange(40_000, list)).toEqual({ start: 985, end: 1000 });
  });

  it("draws everything when the list is shorter than the scroller", () => {
    expect(visibleRange(0, { ...list, count: 3 })).toEqual({ start: 0, end: 3 });
  });
});
