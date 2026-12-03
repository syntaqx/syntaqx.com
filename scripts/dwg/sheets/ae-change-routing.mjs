// How an unattended change is routed: a person approves the plan, a
// deterministic policy scores the change into a tier, every tier goes
// through the same required checks and progressive rollout, and a failed
// verdict rolls back on its own. Embedded in
// content/docs/development/autonomous-engineering.md.
import { sheet } from "../kit.mjs";

const TIERS = ["tier 0 · unattended", "tier 1 · second model", "tier 2 · a person"];

export default function draw() {
  const W = 760,
    x = 20;
  const cols = [112, 116, 156, 124, 104];
  const gap = (W - 2 * x - cols.reduce((a, b) => a + b, 0)) / (cols.length - 1);
  const X = (i) => x + cols.slice(0, i).reduce((a, b) => a + b + gap, 0);
  const s = sheet({ prefix: "ae-cr", width: W });

  const th = 28,
    tstep = 46,
    t0 = 86;
  const cy = t0 + tstep + th / 2; // the middle tier's center: the main row
  const mh = 54; // a label and two sub lines
  const main = (i, label, sub, o = {}) =>
    s.node(X(i), cy - mh / 2, cols[i], mh, label, { sub, ...o });

  s.comment("Intent: a person approves what gets built");
  const plan = s.node(X(0), 24, cols[0], th, "approved plan", { kind: "actor" });

  s.comment("The main row");
  const change = main(0, "change", ["agent or", "bot PR"]);
  const policy = main(1, "policy", ["paths, size,", "deps, tests"]);
  const net = main(3, "required checks", ["tests, preview,", "merge queue"]);
  const roll = main(4, "canary", ["automated", "verdict"]);
  s.connect(plan, change, { from: "b", to: "t" });
  s.connect(change, policy, { hl: true });

  s.comment("Tiers");
  const tiers = TIERS.map((t, i) =>
    s.node(X(2), t0 + i * tstep, cols[2], th, t, { hl: i === 0 }),
  );
  const inX = (policy.x2 + tiers[0].x) / 2;
  const outX = (tiers[0].x2 + net.x) / 2;
  s.fanOut(policy, tiers, { via: inX, hl: 0 });
  s.fanIn(tiers, net, { via: outX, hl: [0] });
  s.connect(net, roll, { hl: true });
  const ny = s.note(tiers[2], "an agent can raise its own tier, never lower it", { anchor: "center" });

  s.comment("A failed verdict undoes itself");
  const back = s.node(roll.x, ny + 22, roll.w, th, "rolled back", { end: true, fill: 1 });
  s.connect(roll, back, { from: "b", to: "t", alt: true, label: "diverges", side: "left" });

  const lg = s.legend(x, back.y2 + 30, [
    { kind: "hl", label: "the unattended path" },
    { kind: "alt", label: "the automatic exit" },
    { kind: "actor", label: "a person" },
  ]);
  s.height = Math.ceil(lg.y + 22);
  return s.toString();
}
