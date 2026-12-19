import { describe, it, expect } from "vitest";
import { parseFirstAdded, parseLastModified, sidebarOnly } from "./doc-dates";

const S = "\u0001";
const log = [
  `${S}c3${S}2026-10-22T12:00:00-06:00`,
  "",
  "content/docs/requests/idempotency.md",
  "content/docs/money/amounts.md",
  `${S}c2${S}2026-09-01T09:00:00-06:00`,
  "",
  "content/docs/money/amounts.md",
  "content/docs/api-design/webhooks.md",
  `${S}c1${S}2026-05-10T08:00:00-06:00`,
  "",
  "content/docs/fundamentals/time.md",
  "content/docs/api-design/webhooks.md",
].join("\n");

describe("parseLastModified()", () => {
  it("keeps each file's newest commit date", () => {
    const dates = parseLastModified(log);
    expect(dates.get("content/docs/requests/idempotency.md")).toBe("2026-10-22T12:00:00-06:00");
    expect(dates.get("content/docs/money/amounts.md")).toBe("2026-10-22T12:00:00-06:00");
    expect(dates.get("content/docs/api-design/webhooks.md")).toBe("2026-09-01T09:00:00-06:00");
    expect(dates.get("content/docs/fundamentals/time.md")).toBe("2026-05-10T08:00:00-06:00");
  });

  it("drops files whose newest commit is a shallow boundary, instead of guessing", () => {
    const dates = parseLastModified(log, new Set(["c1"]));
    // Last changed at the boundary: the real date isn't in the history.
    expect(dates.has("content/docs/fundamentals/time.md")).toBe(false);
    // Changed after the boundary: still known.
    expect(dates.get("content/docs/api-design/webhooks.md")).toBe("2026-09-01T09:00:00-06:00");
  });

  it("follows moves: a pure rename keeps the date of the last real edit", () => {
    const moves = [
      `${S}c3${S}2026-10-26T12:00:00-06:00`,
      "",
      "R100\tcontent/docs/industries/payments/ach.md\tcontent/books/payments/ach.md",
      "R092\tcontent/docs/industries/payments/money.md\tcontent/books/payments/money.md",
      `${S}c2${S}2026-09-01T09:00:00-06:00`,
      "",
      "M\tcontent/docs/industries/payments/ach.md",
      "D\tcontent/docs/old.md",
    ].join("\n");
    const dates = parseLastModified(moves);
    expect(dates.get("content/books/payments/ach.md")).toBe("2026-09-01T09:00:00-06:00");
    // Edited while it moved: the move is its last change.
    expect(dates.get("content/books/payments/money.md")).toBe("2026-10-26T12:00:00-06:00");
    expect(dates.has("content/docs/industries/payments/ach.md")).toBe(false);
    expect(dates.has("content/docs/old.md")).toBe(false);
  });

  it("skips ignored commits: a link rewrite keeps the date of the last real edit", () => {
    const dates = parseLastModified(log, new Set(), new Set(["c3"]));
    expect(dates.get("content/docs/money/amounts.md")).toBe("2026-09-01T09:00:00-06:00");
    // Never changed outside the ignored commit: its date is all there is.
    expect(dates.get("content/docs/requests/idempotency.md")).toBe("2026-10-22T12:00:00-06:00");
  });

  it("follows a move made in an ignored commit back to the last real edit", () => {
    const moves = [
      `${S}c2${S}2026-11-03T12:00:00-06:00`,
      "",
      "R095\tcontent/docs/architecture/audit-trails.md\tcontent/docs/building-blocks/audit-trails.md",
      `${S}c1${S}2026-10-01T09:00:00-06:00`,
      "",
      "M\tcontent/docs/architecture/audit-trails.md",
    ].join("\n");
    const dates = parseLastModified(moves, new Set(), new Set(["c2"]));
    expect(dates.get("content/docs/building-blocks/audit-trails.md")).toBe(
      "2026-10-01T09:00:00-06:00",
    );
  });

  it("shows no date when the only real edit is past a shallow boundary", () => {
    const dates = parseLastModified(log, new Set(["c2"]), new Set(["c3"]));
    expect(dates.has("content/docs/money/amounts.md")).toBe(false);
  });
});

describe("sidebarOnly()", () => {
  const raw = [
    `${S}c2${S}2026-12-18T12:00:00-07:00`,
    "",
    ":100644 100644 aaaaaaaa bbbbbbbb M\tcontent/docs/money/amounts.md",
    ":100644 100644 cccccccc dddddddd M\tcontent/docs/playbook.md",
    "14\t14\tcontent/docs/playbook.md",
    `${S}c1${S}2026-09-01T09:00:00-06:00`,
    "",
    ":000000 100644 00000000 aaaaaaaa A\tcontent/docs/money/amounts.md",
    ":000000 100644 00000000 cccccccc A\tcontent/docs/playbook.md",
    "90\t0\tcontent/docs/money/amounts.md",
    "80\t0\tcontent/docs/playbook.md",
  ].join("\n");

  it("finds files whose changes git left out of the counts", () => {
    expect([...sidebarOnly(raw)]).toEqual(["c2 content/docs/money/amounts.md"]);
  });

  it("keeps a reordered page's date while a real edit in the same commit counts", () => {
    const dates = parseLastModified(raw, new Set(), sidebarOnly(raw));
    expect(dates.get("content/docs/money/amounts.md")).toBe("2026-09-01T09:00:00-06:00");
    expect(dates.get("content/docs/playbook.md")).toBe("2026-12-18T12:00:00-07:00");
  });
});

describe("parseFirstAdded()", () => {
  it("keeps each file's oldest commit date", () => {
    const dates = parseFirstAdded(log);
    expect(dates.get("content/docs/requests/idempotency.md")).toBe("2026-10-22T12:00:00-06:00");
    expect(dates.get("content/docs/money/amounts.md")).toBe("2026-09-01T09:00:00-06:00");
    expect(dates.get("content/docs/api-design/webhooks.md")).toBe("2026-05-10T08:00:00-06:00");
  });

  it("drops files first seen at a shallow boundary", () => {
    const dates = parseFirstAdded(log, new Set(["c1"]));
    expect(dates.has("content/docs/api-design/webhooks.md")).toBe(false);
    expect(dates.get("content/docs/money/amounts.md")).toBe("2026-09-01T09:00:00-06:00");
  });

  it("follows moves back to the original path, and dates a re-added file from its newer add", () => {
    const history = [
      `${S}c3${S}2026-10-26T12:00:00-06:00`,
      "",
      "R100\tcontent/docs/industries/payments/ach.md\tcontent/books/payments/ach.md",
      "A\tcontent/docs/old.md",
      `${S}c2${S}2026-09-01T09:00:00-06:00`,
      "",
      "M\tcontent/docs/industries/payments/ach.md",
      "D\tcontent/docs/old.md",
      `${S}c1${S}2026-05-10T08:00:00-06:00`,
      "",
      "A\tcontent/docs/industries/payments/ach.md",
      "A\tcontent/docs/old.md",
    ].join("\n");
    const dates = parseFirstAdded(history);
    expect(dates.get("content/books/payments/ach.md")).toBe("2026-05-10T08:00:00-06:00");
    expect(dates.get("content/docs/old.md")).toBe("2026-10-26T12:00:00-06:00");
  });
});
