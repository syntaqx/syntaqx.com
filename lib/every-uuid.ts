/**
 * Every version 4 UUID, as a list that is never stored. A v4 UUID has 122
 * random bits, so row n is n run through a fixed shuffle and written out as a
 * UUID. The shuffle runs backwards too, which is how a UUID finds its row.
 * ES2017 target, so BigInt() instead of literals.
 */
const big = BigInt;
const HALF = big(61);
const HALF_MASK = (big(1) << HALF) - big(1);

export const UUID_COUNT = big(1) << big(122);

// A Feistel network: reversible whatever the mixing does, so no two rows
// share a UUID and none is missing. It only has to look random, not be secure.
const KEYS = [
  "0x9e3779b97f4a7c15",
  "0xbf58476d1ce4e5b9",
  "0x94d049bb133111eb",
  "0xd6e8feb86659fd93",
  "0xa0761d6478bd642f",
  "0xe7037ed1a0b428db",
].map(big);

function mix(half: bigint, key: bigint): bigint {
  let x = ((half ^ key) * KEYS[1]) & HALF_MASK;
  x ^= x >> big(29);
  x = (x * KEYS[2]) & HALF_MASK;
  return x ^ (x >> big(31));
}

function shuffle(n: bigint): bigint {
  let left = n >> HALF;
  let right = n & HALF_MASK;
  for (const key of KEYS) [left, right] = [right, left ^ mix(right, key)];
  return (left << HALF) | right;
}

function unshuffle(n: bigint): bigint {
  let left = n >> HALF;
  let right = n & HALF_MASK;
  for (const key of KEYS.toReversed()) [left, right] = [right ^ mix(left, key), left];
  return (left << HALF) | right;
}

const dashed = (hex: string) =>
  [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join(
    "-",
  );

/** The UUID on row n, from 0. */
export function uuidAt(n: bigint): string {
  const bits = shuffle(n);
  // 48 random bits, the version (4), 12 more, the variant (binary 10), 62 more.
  const value =
    ((bits >> big(74)) << big(80)) |
    (big(4) << big(76)) |
    (((bits >> big(62)) & big(0xfff)) << big(64)) |
    (big(2) << big(62)) |
    (bits & ((big(1) << big(62)) - big(1)));
  return dashed(value.toString(16).padStart(32, "0"));
}

/** The row a v4 UUID is on. */
export function rowOf(uuid: string): bigint {
  const value = big(`0x${uuid.replaceAll("-", "")}`);
  return unshuffle(
    ((value >> big(80)) << big(74)) |
      (((value >> big(64)) & big(0xfff)) << big(62)) |
      (value & ((big(1) << big(62)) - big(1))),
  );
}

const TEMPLATE = "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx";

const fits = (slot: string, char: string) =>
  slot === "x" ? /[0-9a-f]/.test(char) : slot === "y" ? /[89ab]/.test(char) : slot === char;

/**
 * A random v4 UUID containing the text, or null when none does. There's no
 * list to search: it writes the text anywhere it fits and fills in the rest.
 * Text without dashes matches across them.
 */
export function uuidContaining(text: string, random: () => number = Math.random): string | null {
  const template = text.includes("-") ? TEMPLATE : TEMPLATE.replaceAll("-", "");
  const offsets: number[] = [];
  for (let at = 0; at + text.length <= template.length; at++) {
    if ([...text].every((char, i) => fits(template[at + i], char))) offsets.push(at);
  }
  if (offsets.length === 0) return null;

  const at = offsets[Math.floor(random() * offsets.length)];
  const filled = [...template].map((slot, i) => {
    if (i >= at && i < at + text.length) return text[i - at];
    if (slot === "x") return Math.floor(random() * 16).toString(16);
    return slot === "y" ? "89ab"[Math.floor(random() * 4)] : slot;
  });
  return dashed(filled.join("").replaceAll("-", ""));
}
