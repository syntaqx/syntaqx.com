import { describe, expect, it } from "vitest";
import { rowOf, UUID_COUNT, uuidAt, uuidContaining } from "./every-uuid";

const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const one = BigInt(1);
const rows = [
  ...Array.from({ length: 2000 }, (_, i) => BigInt(i)),
  ...Array.from({ length: 2000 }, (_, i) => (UUID_COUNT / BigInt(2000)) * BigInt(i) + BigInt(i)),
  UUID_COUNT - one,
];

describe("every UUID", () => {
  it("has 2^122 rows", () => {
    expect(UUID_COUNT.toString()).toBe("5316911983139663491615228241121378304");
  });

  it("puts a valid v4 UUID on every row, and finds the row again", () => {
    for (const n of rows) {
      const uuid = uuidAt(n);
      expect(uuid).toMatch(V4);
      expect(rowOf(uuid)).toBe(n);
    }
  });

  it("covers the smallest and largest v4 UUIDs", () => {
    for (const uuid of [
      "00000000-0000-4000-8000-000000000000",
      "ffffffff-ffff-4fff-bfff-ffffffffffff",
    ]) {
      const n = rowOf(uuid);
      expect(n >= BigInt(0) && n < UUID_COUNT).toBe(true);
      expect(uuidAt(n)).toBe(uuid);
    }
  });

  it("looks shuffled: neighbors share no more digits than chance", () => {
    let same = 0;
    for (let i = 0; i < 2000; i++) {
      const [a, b] = [uuidAt(BigInt(i)), uuidAt(BigInt(i + 1))];
      // The first 12 digits are all random, so 1 in 16 should match.
      for (const at of [0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12]) if (a[at] === b[at]) same++;
    }
    expect(same / (2000 * 12)).toBeGreaterThan(0.05);
    expect(same / (2000 * 12)).toBeLessThan(0.075);
  });
});

describe("uuidContaining()", () => {
  it("writes the text into a valid v4 UUID", () => {
    for (const text of ["", "c0ffee", "dead-", "-4", "cafe-4"]) {
      for (let i = 0; i < 50; i++) {
        const uuid = uuidContaining(text)!;
        expect(uuid).toMatch(V4);
        if (text.includes("-")) expect(uuid).toContain(text);
        else expect(uuid.replaceAll("-", "")).toContain(text);
      }
    }
  });

  it("returns a whole UUID as itself, with or without dashes", () => {
    const uuid = uuidAt(BigInt(2013));
    expect(uuidContaining(uuid)).toBe(uuid);
    expect(uuidContaining(uuid.replaceAll("-", ""))).toBe(uuid);
  });

  it("returns null for text no v4 UUID contains", () => {
    expect(uuidContaining("hello")).toBeNull();
    expect(uuidContaining("-7000-8")).toBeNull();
    expect(uuidContaining("0190b5a0-0000-7000-8000-000000000000")).toBeNull();
  });
});
