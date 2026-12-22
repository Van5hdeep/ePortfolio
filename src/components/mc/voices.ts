/** Footsteps and creature calls, worked out in code: no recordings, nothing taken from the game. */
export const RATE = 24000;
/** Points over the length of a sound, 0 to 1: [when, value]. */
type Curve = number | [number, number][];
const along = (c: Curve, t: number) => {
  if (typeof c === "number") return c;
  let i = 0; while (i < c.length - 2 && t > c[i + 1][0]) i++;
  const [a, x] = c[i], [b, y] = c[i + 1], k = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x + (y - x) * k * k * (3 - 2 * k);
};
/** Same seed, same sound. */
const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** A resonance whose pitch may move while it rings. The mouth moves every 32 samples, which is plenty. */
function filter() {
  let a = 0, b = 0, at = -1, g = 0, k = 1, h = 1;
  return (x: number, f: number, q: number) => {
    if (f !== at) { at = f; g = Math.tan((Math.PI * Math.min(f, RATE * 0.45)) / RATE); k = 1 / q; h = 1 / (1 + g * (g + k)); }
    const v1 = h * (a + g * (x - b)), v2 = b + g * v1;
    a = 2 * v1 - a; b = 2 * v2 - b; return v1 * k;
  };
}
/** Even loudness for every sound, soft limit, no clicks at the ends. */
function finish(d: Float32Array, loud = 0.17) {
  let sum = 0, n = 0, top = 0; for (const v of d) top = Math.max(top, Math.abs(v));
  for (const v of d) if (Math.abs(v) > top * 0.05) { sum += v * v; n++; }
  const k = loud / Math.max(1e-6, Math.sqrt(sum / Math.max(1, n))), edge = Math.round(RATE * 0.004);
  for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * k) * Math.min(1, i / edge, (d.length - 1 - i) / edge);
  return d;
}
const blank = (s: number) => new Float32Array(Math.round(s * RATE));

type Throat = {
  len: number; pitch: Curve; amp: Curve; /** resonances of the mouth: [pitch, strength, sharpness] */ mouth: [Curve, number, number][];
  /** 0 dark to 1 bright */ bright?: number; /** air in the voice */ air?: number; /** unsteady pitch */ rough?: number; /** [times a second, depth] */ shake?: [number, number]; tremble?: [number, number];
};
/** A throat: a buzzing source with some air, shaped by the mouth. */
function throat(o: Throat, seed: number, d = blank(o.len), from = 0) {
  const r = dice(seed), n = Math.round(o.len * RATE), F = o.mouth.map(() => filter()), at = o.mouth.map(() => 0), bright = o.bright ?? 0.7; let ph = 0, soft = 0, wander = 0, base = 0, loud = 0, was = 0;
  for (let i = 0; i < n && i + from < d.length; i++) {
    const t = i / n, s = i / RATE; wander += ((r() - 0.5) * 2 - wander) * 0.004;
    if (!(i & 31)) { base = along(o.pitch, t); loud = along(o.amp, t); o.mouth.forEach(([c], j) => { at[j] = along(c, t); }); }
    const f = base * (1 + wander * 9 * (o.rough ?? 0.02) + (o.shake ? Math.sin(s * o.shake[0] * 6.283) * o.shake[1] : 0));
    ph += f / RATE; ph -= Math.floor(ph);
    soft += ((ph < 0.62 ? Math.sin((ph / 0.62) * 1.9) ** 2 : 0) - 0.3 - soft) * 0.7;
    const src = soft * (1 - (o.air ?? 0.05)) + (r() - 0.5) * (o.air ?? 0.05) * (0.4 + ph), a = loud * (o.tremble ? 1 - o.tremble[1] * (0.5 + 0.5 * Math.sin(s * o.tremble[0] * 6.283)) : 1);
    let v = 0; for (let j = 0; j < F.length; j++) v += F[j](src, at[j], o.mouth[j][2]) * o.mouth[j][1];
    d[i + from] += (v - was * bright) * a; was = v; // sound leaves a mouth brighter than it is made
  }
  return d;
}
/** Many tiny knocks or crackles: leaves, grit, snow, bones. */
function grains(len: number, seed: number, o: { n: number; low: number; high: number; q: number; ring: number; over?: Curve }) {
  const r = dice(seed), d = blank(len);
  for (let g = 0; g < o.n; g++) {
    const t = r(), at = Math.floor(t * 0.85 * d.length), f = o.low * (o.high / o.low) ** r(), F = filter(), v = (0.35 + r() * 0.65) * along(o.over ?? 1, t), m = Math.round(o.ring * (0.6 + r() * 0.8) * RATE);
    for (let i = 0; i < m && at + i < d.length; i++) d[at + i] += F((r() - 0.5) * Math.exp((-i / m) * 5), f, o.q) * v;
  }
  return d;
}
/** Moving air or water. */
function hiss(len: number, seed: number, f: Curve, q: number, amp: Curve, beat?: [number, number]) {
  const r = dice(seed), d = blank(len), F = filter(), G = filter(); let c = 0, a = 0;
  for (let i = 0; i < d.length; i++) { const t = i / d.length; if (!(i & 15)) { c = along(f, t); a = along(amp, t); } d[i] = G(F(r() - 0.5, c, q), c, q) * a * (beat ? 1 - beat[1] * (0.5 + 0.5 * Math.sin((i / RATE) * beat[0] * 6.283)) : 1); }
  return d;
}
/** Something solid being hit: [pitch, strength, seconds] for each tone. */
function knock(len: number, tones: [number, number, number][], drop = 0) {
  const d = blank(len);
  for (const [f, g, s] of tones) {
    const fade = Math.exp(-1 / (s * RATE)), ease = Math.exp(-60 / RATE); let ph = 0, e = g, b = drop;
    for (let i = 0; i < d.length && e > 0.0004; i++) { ph += (f * (1 + b)) / RATE; b *= ease; d[i] += Math.sin(ph * 6.283) * e * Math.min(1, i / (RATE * 0.0015)); e *= fade; }
  }
  return d;
}
/** Adds sounds together: [sound, strength, start in seconds]. */
function mix(len: number, ...parts: [Float32Array, number, number?][]) {
  const d = blank(len); for (const [p, g, at = 0] of parts) { let top = 1e-6; for (const v of p) top = Math.max(top, Math.abs(v)); const o = Math.round(at * RATE); for (let i = 0; i < p.length && i + o < d.length; i++) d[i + o] += (p[i] / top) * g; }
  return d;
}
const HIT: Curve = [[0, 0], [0.06, 1], [0.4, 0.45], [1, 0]];

/** What a foot sounds like on each surface. */
const STEPS: Record<string, (s: number) => Float32Array> = {
  grass: (s) => mix(0.2, [hiss(0.2, s, [[0, 1900], [0.5, 2700], [1, 2000]], 0.8, HIT), 0.55], [grains(0.18, s + 1, { n: 26, low: 1500, high: 4200, q: 2, ring: 0.012, over: [[0, 1], [1, 0.2]] }), 0.7], [knock(0.1, [[105, 1, 0.02]], 0.5), 0.35]),
  dirt: (s) => mix(0.17, [grains(0.16, s, { n: 34, low: 500, high: 1900, q: 1.6, ring: 0.014, over: [[0, 1], [1, 0.15]] }), 0.9], [knock(0.1, [[120, 1, 0.022]], 0.6), 0.5]),
  stone: (s) => mix(0.13, [grains(0.1, s, { n: 9, low: 1300, high: 3400, q: 3, ring: 0.009, over: [[0, 1], [1, 0.1]] }), 0.75], [knock(0.12, [[410, 0.5, 0.012], [175, 1, 0.018]], 0.5), 0.6]),
  wood: (s) => mix(0.2, [knock(0.2, [[168 + (s % 3) * 9, 1, 0.034], [342, 0.6, 0.024], [611, 0.35, 0.014], [1030, 0.15, 0.008]], 0.25), 0.9], [grains(0.05, s, { n: 5, low: 900, high: 2300, q: 2, ring: 0.008 }), 0.3]),
  snow: (s) => mix(0.24, [grains(0.24, s, { n: 90, low: 900, high: 3600, q: 2.4, ring: 0.008, over: [[0, 0.5], [0.3, 1], [1, 0.25]] }), 0.9], [hiss(0.22, s + 3, [[0, 1100], [1, 2100]], 1.2, HIT), 0.35], [knock(0.12, [[90, 1, 0.03]]), 0.25]),
  sand: (s) => mix(0.2, [hiss(0.2, s, [[0, 2600], [1, 1500]], 0.7, HIT), 0.8], [knock(0.09, [[95, 1, 0.02]]), 0.25]),
  cloth: (s) => mix(0.13, [hiss(0.13, s, 420, 0.7, HIT), 0.7], [knock(0.1, [[92, 1, 0.022]]), 0.5]),
  water: (s) => mix(0.42, [hiss(0.42, s, [[0, 700], [0.3, 1700], [1, 600]], 0.9, [[0, 0], [0.12, 1], [0.5, 0.35], [1, 0]]), 0.8], ...[0.06, 0.13, 0.21, 0.27].map((at, i): [Float32Array, number, number] => [throat({ len: 0.06, pitch: [[0, 420 + i * 130], [1, 900 + i * 160]], amp: HIT, mouth: [[1000, 1, 0.6]], air: 0 }, s + i), 0.2, at])),
};
/** Each creature's call, a little different every time. */
const CALLS: Record<string, (s: number) => Float32Array> = {
  cow: (s) => throat({ len: 1.5 + (s % 3) * 0.15, pitch: [[0, 118], [0.35, 152], [0.7, 146], [1, 104]], amp: [[0, 0], [0.12, 0.7], [0.4, 1], [0.75, 0.8], [1, 0]], mouth: [[[[0, 230], [0.3, 420], [1, 300]], 1, 5], [[[0, 650], [0.35, 880], [1, 640]], 0.7, 6], [2250, 0.16, 6]], air: 0.06, rough: 0.05 }, s),
  sheep: (s) => throat({ len: 0.85 + (s % 2) * 0.2, pitch: [[0, 300], [0.15, 345], [1, 280]], amp: [[0, 0], [0.08, 1], [0.7, 0.8], [1, 0]], mouth: [[[[0, 420], [0.15, 760], [1, 660]], 1, 5], [1450, 0.8, 7], [2700, 0.35, 7]], air: 0.12, rough: 0.05, shake: [8.5, 0.035], tremble: [8.5, 0.62] }, s),
  pig: (s) => { const n = 2 + (s % 2), d = blank(0.27 * n); for (let i = 0; i < n; i++) throat({ len: 0.19 + (i % 2) * 0.05, pitch: [[0, 92], [0.4, 128], [1, 84]], amp: [[0, 0], [0.15, 1], [0.6, 0.7], [1, 0]], mouth: [[480, 1, 4], [1180, 0.7, 5], [2400, 0.25, 5]], air: 0.42, rough: 0.16, tremble: [38, 0.65] }, s + i * 5, d, Math.round(i * 0.25 * RATE)); return d; },
  hen: (s) => { const n = 3 + (s % 3), d = blank(0.17 * n + 0.2); for (let i = 0; i < n; i++) { const last = i === n - 1 && s % 2 === 0; throat({ len: last ? 0.26 : 0.075, pitch: last ? [[0, 520], [0.4, 820], [1, 600]] : [[0, 620], [0.3, 540], [1, 380]], amp: [[0, 0], [0.12, 1], [1, 0]], mouth: [[1050, 1, 4], [2500, 0.6, 6]], air: 0.12, rough: 0.05 }, s + i, d, Math.round(i * 0.17 * RATE)); } return d; },
  horse: (s) => s % 2 ? mix(0.9, [hiss(0.8, s, [[0, 900], [0.4, 640], [1, 420]], 1.3, [[0, 0], [0.1, 1], [0.6, 0.7], [1, 0]], [24, 0.85]), 1])
    : throat({ len: 1.5, pitch: [[0, 620], [0.18, 1020], [0.55, 760], [1, 380]], amp: [[0, 0], [0.12, 1], [0.6, 0.75], [1, 0]], mouth: [[950, 1, 3], [1900, 0.7, 4], [3000, 0.35, 5]], air: 0.16, rough: 0.04, shake: [11, 0.07], tremble: [11, 0.6] }, s),
  wolf: (s) => { const d = blank(0.62); for (let i = 0; i < 1 + (s % 2) * 1; i++) throat({ len: 0.17, pitch: [[0, 260], [0.25, 430], [1, 190]], amp: [[0, 0], [0.1, 1], [0.45, 0.7], [1, 0]], mouth: [[[[0, 480], [0.3, 860], [1, 520]], 1, 3], [1500, 0.7, 5], [2700, 0.3, 5]], air: 0.2, rough: 0.09 }, s + i, d, Math.round(i * 0.31 * RATE)); return d; },
  cat: (s) => throat({ len: 0.72 + (s % 3) * 0.08, pitch: [[0, 430], [0.35, 640], [0.7, 560], [1, 390]], amp: [[0, 0], [0.2, 0.8], [0.45, 1], [1, 0]], mouth: [[[[0, 380], [0.4, 1020], [1, 520]], 1, 5], [[[0, 2300], [0.4, 1750], [1, 1100]], 0.7, 7], [3300, 0.25, 7]], air: 0.06, rough: 0.02 }, s),
  fox: (s) => { const d = blank(0.7); for (let i = 0; i < 2; i++) throat({ len: 0.2, pitch: [[0, 560], [0.3, 830], [1, 470]], amp: [[0, 0], [0.12, 1], [1, 0]], mouth: [[1000, 1, 3], [2100, 0.7, 5]], air: 0.24, rough: 0.09 }, s + i, d, Math.round(i * 0.32 * RATE)); return d; },
  bee: (s) => throat({ len: 1.4, pitch: [[0, 205], [0.3, 232], [0.6, 214], [1, 226]], amp: [[0, 0], [0.3, 1], [0.7, 0.8], [1, 0]], mouth: [[430, 1, 1.4], [1300, 0.5, 2], [2600, 0.22, 2]], air: 0.05, rough: 0.05, shake: [5.5, 0.02] }, s),
  villager: (s) => throat({ len: 0.42 + (s % 3) * 0.1, pitch: s % 2 ? [[0, 126], [0.5, 108], [1, 142]] : [[0, 138], [0.4, 150], [1, 98]], amp: [[0, 0], [0.12, 1], [0.7, 0.8], [1, 0]], mouth: [[290, 1, 6], [960, 0.42, 7], [2250, 0.2, 7]], air: 0.04, rough: 0.03 }, s),
  golem: (s) => mix(0.9, [knock(0.8, [[196, 1, 0.12], [523, 0.6, 0.16], [861, 0.45, 0.1], [1387, 0.3, 0.07], [2110, 0.14, 0.05]]), 0.7], [knock(0.3, [[62, 1, 0.07]], 0.6), 0.8], [hiss(0.4, s, [[0, 480], [1, 260]], 3, [[0, 0], [0.4, 1], [1, 0]], [31, 0.8]), 0.4, 0.28]),
  zombie: (s) => throat({ len: 1.25 + (s % 3) * 0.2, pitch: [[0, 84], [0.3, 101], [0.7, 78], [1, 62]], amp: [[0, 0], [0.2, 0.8], [0.5, 1], [1, 0]], mouth: [[[[0, 380], [0.4, 620], [1, 360]], 1, 4], [[[0, 900], [0.4, 1080], [1, 820]], 0.6, 5], [2300, 0.16, 5]], air: 0.24, rough: 0.14, tremble: [27, 0.4] }, s),
  skeleton: (s) => mix(0.62, ...[0, 0.07, 0.13, 0.24, 0.3, 0.41].map((at, i): [Float32Array, number, number] => [knock(0.12, [[880 + ((s * 7 + i * 53) % 9) * 95, 1, 0.012], [1930 + ((s + i * 31) % 7) * 120, 0.5, 0.008], [430, 0.4, 0.014]]), 0.5 + ((s + i) % 3) * 0.2, at + ((s * (i + 1)) % 5) * 0.006])),
  spider: (s) => hiss(0.85, s, [[0, 3400], [0.5, 4300], [1, 3000]], 1.6, [[0, 0], [0.15, 1], [0.6, 0.6], [1, 0]], [33, 0.8]),
  creeper: (s) => hiss(1.1, s, [[0, 2600], [1, 5200]], 0.9, [[0, 0], [0.7, 1], [0.86, 0.8], [1, 0]]),
  enderman: (s) => { const d = throat({ len: 1.1, pitch: [[0, 170], [0.4, 95], [0.7, 210], [1, 120]], amp: [[0, 0], [0.55, 1], [0.8, 0.7], [1, 0]], mouth: [[[[0, 1200], [0.5, 420], [1, 1500]], 1, 5], [[[0, 2400], [0.5, 1000], [1, 2700]], 0.6, 6]], air: 0.16, rough: 0.05, shake: [6, 0.08] }, s); for (let i = 0; i < d.length; i++) d[i] *= 0.55 + 0.45 * Math.sin((i / RATE) * 6.283 * 47); return d; },
  witch: (s) => { const n = 4 + (s % 2), d = blank(0.15 * n + 0.15); for (let i = 0; i < n; i++) throat({ len: 0.13, pitch: [[0, 430 - i * 28], [0.3, 470 - i * 30], [1, 330 - i * 22]], amp: [[0, 0], [0.18, 1 - i * 0.12], [1, 0]], mouth: [[620, 1, 5], [1750, 0.8, 7], [2800, 0.4, 7]], air: 0.24, rough: 0.05 }, s + i, d, Math.round(i * 0.15 * RATE)); return d; },
  slime: (s) => mix(0.42, [hiss(0.3, s, [[0, 380], [0.4, 1150], [1, 300]], 3.5, HIT), 0.8], [throat({ len: 0.28, pitch: [[0, 240], [0.4, 95], [1, 170]], amp: HIT, mouth: [[420, 1, 2]], air: 0.1 }, s), 0.6, 0.03], [grains(0.25, s, { n: 9, low: 500, high: 1500, q: 6, ring: 0.02 }), 0.35, 0.1]),
  warden: (s) => mix(1.5, [knock(0.4, [[58, 1, 0.09], [116, 0.8, 0.07], [232, 0.6, 0.05], [348, 0.3, 0.03]], 0.8), 1], [knock(0.4, [[52, 1, 0.08], [104, 0.8, 0.07], [208, 0.55, 0.05], [312, 0.25, 0.03]], 0.8), 0.8, 0.26], [throat({ len: 0.9, pitch: [[0, 58], [0.5, 71], [1, 50]], amp: [[0, 0], [0.5, 1], [1, 0]], mouth: [[300, 1, 3], [720, 0.7, 4]], air: 0.3, rough: 0.15 }, s), 0.6, 0.5]),
};
/** Kinds that share a voice. */
const SAME: Record<string, string> = { farmer: "villager", librarian: "villager", smith: "villager" };
export const VARIANTS = 3;
export const STEP_NAMES = Object.keys(STEPS), CALL_NAMES = Object.keys(CALLS);
export const makeStep = (surface: string, v: number) => finish((STEPS[surface] ?? STEPS.stone)(11 + v * 17), 0.14);
export const voiceOf = (kind: string) => (CALLS[SAME[kind] ?? kind] ? SAME[kind] ?? kind : "");
export const makeCall = (voice: string, v: number) => finish(CALLS[voice](4 + v * 7));

/** Which footstep a block gets. */
export function surfaceOf(block: string) {
  if (block === "Water") return "water";
  if (/Snow|Frost/.test(block) && !/Leaves/.test(block)) return "snow";
  if (/Leaves|Grass|Fern|Poppy|Daisy|Cornflower|Hay|Wheat|Mushroom/.test(block)) return "grass";
  if (/Wool|Carpet/.test(block)) return "cloth";
  if (block === "Sand") return "sand";
  if (/Dirt|Gravel|Farmland/.test(block)) return "dirt";
  if (/Oak|Birch|Spruce|Bookshelf|Crafting|Chest|Jukebox|Campfire|Torch/.test(block)) return "wood";
  return "stone";
}
