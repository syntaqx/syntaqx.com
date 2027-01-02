import { describe, expect, it } from "vitest";
import { uuidAt } from "./every-uuid";
import { parseFavorites, toggled } from "./favorite-uuids";

const [a, b] = [uuidAt(BigInt(0)), uuidAt(BigInt(1))];

describe("favorite UUIDs", () => {
  it("adds to the front and removes", () => {
    expect(toggled([a], b)).toEqual([b, a]);
    expect(toggled([b, a], b)).toEqual([a]);
  });

  it("reads back what it saved", () => {
    expect(parseFavorites(JSON.stringify([b, a]))).toEqual([b, a]);
  });

  it("ignores saved text it can't use", () => {
    expect(parseFavorites("")).toEqual([]);
    expect(parseFavorites("{}")).toEqual([]);
    expect(parseFavorites("not json")).toEqual([]);
    expect(parseFavorites(JSON.stringify([a, a, 7, "nope"]))).toEqual([a]);
  });
});
