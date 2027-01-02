import { describe, expect, it } from "vitest";
import { hexNetwork, SIDE } from "./hex-network";

const steps = (d: string) =>
  d
    .split("M")
    .slice(1)
    .flatMap((run) => {
      const points = run.split("L").map((p) => p.split(" ").map(Number));
      return points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
    });

describe("hexNetwork", () => {
  const network = hexNetwork("posts", 1280, 480);

  it("grows the same network from the same seed, and another from another", () => {
    expect(hexNetwork("posts", 1280, 480)).toEqual(network);
    expect(hexNetwork("tools", 1280, 480)).not.toEqual(network);
  });

  it("only ever runs along hexagon edges", () => {
    for (const d of [network.branches, ...network.routes]) {
      for (const length of steps(d)) expect(Math.abs(length - SIDE)).toBeLessThan(0.3);
    }
  });

  it("carries every route past the right edge", () => {
    for (const route of network.routes) {
      expect(Number(route.split("L").at(-1)!.split(" ")[0])).toBeGreaterThan(1280);
    }
  });
});
