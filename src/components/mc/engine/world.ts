import { B, rng } from "./blocks";

/**
 * The block world: 96 wide, 56 high, 240 long, built by code. The path runs along x = 48 from z = 226 down to z = 25,
 * with a place on one side at every stop. Ground surface is y = 14 near the path.
 */
export const W = 96, H = 56, D = 240, GROUND = 14;
export const blocks = new Uint8Array(W * H * D);
export const idx = (x: number, y: number, z: number) => (y * D + z) * W + x;
export const inside = (x: number, y: number, z: number) => x >= 0 && y >= 0 && z >= 0 && x < W && y < H && z < D;
export const get = (x: number, y: number, z: number) => (inside(x, y, z) ? blocks[idx(x, y, z)] : 0);
export const put = (x: number, y: number, z: number, b: number) => { if (inside(x, y, z)) blocks[idx(x, y, z)] = b; };
function box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, b: number) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) put(x, y, z, b); }
/** Hollow room: walls, floor and roof of given blocks, air inside. */
function room(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, wall: number, floor: number, roof: number) { box(x0, y0, z0, x1, y1, z1, wall); box(x0 + 1, y0 + 1, z0 + 1, x1 - 1, y1 - 1, z1 - 1, 0); box(x0, y0, z0, x1, y0, z1, floor); box(x0, y1, z0, x1, y1, z1, roof); }

const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Smooth value noise in 0..1. */
function noise(x: number, z: number, s: number, seed = 0) {
  const h = (i: number, j: number) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed + 1, 974711); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const fx = x / s, fz = z / s, i = Math.floor(fx), j = Math.floor(fz), u = smooth(0, 1, fx - i), v = smooth(0, 1, fz - j);
  return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
}

/** Where the lake starts: water lies at z below this. */
export const shore = (x: number) => 11.9 - ((x - 48.5) / 23) ** 2 * 12 + noise(x, 3, 4, 11) * 2 - 1;
/** Snow lies at z below this. */
const snowline = (x: number) => 25 + noise(x, 7, 5, 12) * 5;

export const heights = new Uint8Array(W * D);
function height(x: number, z: number) {
  const d = Math.abs(x - 48), n = noise(x, z, 17) * 0.65 + noise(x, z, 7, 3) * 0.35;
  let h = 13 + smooth(12, 24, d) * n * 4 + smooth(24, 47, d) * (14 + n * 16);
  // the big hill with the cave, and hills closing both ends
  const side = smooth(41, 30, d), hill = smooth(188.5, 183, z) * smooth(137, 143, z) * side;
  h = Math.max(h, 13 + hill * (15 + noise(x, z, 9, 5) * 2.5));
  h = Math.max(h, 13 + smooth(231, 239, z) * (12 + n * 8));
  if (z < 34) { const e = z - shore(x); if (e < 0) return Math.floor(12 - Math.min(5, -e * 0.7)); h = 13 + (h - 13) * smooth(1, 14, e); }
  return Math.min(H - 8, Math.floor(h));
}

function tree(x: number, z: number, r: () => number, kind = 0) {
  const g = heights[z * W + x] + 1;
  if (g > 40) return;
  const t = 4 + Math.floor(r() * 3), log = B(kind === 1 ? "birch" : "log"), leaf = B(kind === 1 ? "birchLeaves" : kind === 2 ? "pink" : "leaves");
  for (let y = t - 2; y <= t + 1; y++) { const R = y < t ? 2 : 1; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) if (!(Math.abs(i) === R && Math.abs(j) === R && (R === 1 ? y === t + 1 : r() < 0.6)) && !get(x + i, g + y, z + j)) put(x + i, g + y, z + j, leaf); }
  for (let y = 0; y < t; y++) put(x, g + y, z, log);
  put(x, g - 1, z, B("dirt"));
}

/** 5×7 letters for the name on the hill. */
const FONT: Record<string, string[]> = {
  V: ["X...X", "X...X", "X...X", "X...X", "X...X", ".X.X.", "..X.."], A: [".XXX.", "X...X", "X...X", "XXXXX", "X...X", "X...X", "X...X"], N: ["X...X", "XX..X", "XX..X", "X.X.X", "X..XX", "X..XX", "X...X"],
  S: [".XXXX", "X....", "X....", ".XXX.", "....X", "....X", "XXXX."], H: ["X...X", "X...X", "X...X", "XXXXX", "X...X", "X...X", "X...X"], D: ["XXXX.", "X...X", "X...X", "X...X", "X...X", "X...X", "XXXX."],
  E: ["XXXXX", "X....", "X....", "XXXX.", "X....", "X....", "XXXXX"], P: ["XXXX.", "X...X", "X...X", "XXXX.", "X....", "X....", "X...."], M: ["X...X", "XX.XX", "X.X.X", "X.X.X", "X...X", "X...X", "X...X"], I: ["XXXXX", "..X..", "..X..", "..X..", "..X..", "..X..", "XXXXX"], R: ["XXXX.", "X...X", "X...X", "XXXX.", "X.X..", "X..X.", "X...X"],
};
function write(text: string, cx: number, y: number, z: number) {
  const x0 = Math.round(cx - (text.length * 6 - 1) / 2), face = B("quartz"), back = B("dark");
  [...text].forEach((c, i) => FONT[c]?.forEach((row, j) => [...row].forEach((p, k) => { if (p === "X") { put(x0 + i * 6 + k, y + 6 - j, z, face); if (!get(x0 + i * 6 + k + 1, y + 5 - j, z - 1)) put(x0 + i * 6 + k + 1, y + 5 - j, z - 1, back); } })));
}

/** The patch where blocks can be broken: x, z range and layers. */
export const MINE = { x0: 55, x1: 59, z0: 214, z1: 218, y0: 14, y1: 16 };
export function fillMine() {
  const r = rng(77), pick = ["stone", "stone", "coal", "goldOre", "diamond", "emerald", "stone"];
  for (let y = MINE.y0; y <= MINE.y1; y++) for (let z = MINE.z0; z <= MINE.z1; z++) for (let x = MINE.x0; x <= MINE.x1; x++) {
    const edge = y - MINE.y0; // a small stepped pile
    put(x, y, z, x >= MINE.x0 + edge && x <= MINE.x1 - edge && z >= MINE.z0 + edge && z <= MINE.z1 - edge ? B(pick[Math.floor(r() * pick.length)]) : 0);
  }
}

export function* buildWorld(name: [string, string]): Generator<number> {
  blocks.fill(0);
  const r = rng(20261222), r2 = rng(5150), grass = B("grass"), dirt = B("dirt"), stone = B("stone"), snow = B("snow"), deep = B("deep");
  for (let z = 0; z < D; z++) {
    for (let x = 0; x < W; x++) {
      const h = height(x, z);
      heights[z * W + x] = h;
      const steep = h > 30;
      for (let y = 0; y <= h; y++) put(x, y, z, y < 4 ? deep : y < h - 3 ? stone : y < h ? (steep ? stone : dirt) : h > 40 || (z < 62 && h > 26 + noise(x, z, 6, 13) * 5) ? snow : steep ? stone : grass);
      if (h < 13) { put(x, h, z, noise(x, z, 4, 14) > 0.5 ? B("gravel") : B("sand")); for (let y = h + 1; y <= 13; y++) put(x, y, z, B("water")); }
      if (h >= 18) for (let y = 6; y < h - 3; y++) { const n = r(); if (n < 0.012) put(x, y, z, B("coal")); else if (n < 0.014) put(x, y, z, B("goldOre")); }
    }
    if (z % 40 === 39) yield z / D;
  }
  const air = 0, path = B("path"), planks = B("planks"), dark = B("dark"), log = B("log"), brick = B("brick"), mossy = B("mossy"), cobble = B("cobble"), torch = B("torch"), lamp = B("lamp"), glass = B("glass"), lantern = B("lantern"), G = GROUND;

  // path
  for (let z = 22; z < 232; z++) for (let x = 46; x <= 50; x++) if (!((x === 46 || x === 50) && noise(x, z, 3, 9) < 0.45)) put(x, 13, z, path);

  // 1 overworld: the name on the hill
  write(name[0], 48.5, 41, 176); write(name[1], 48.5, 32, 179);
  // 2 cave: tunnel, chamber, ores
  box(46, G, 134, 50, G + 4, 190, air);
  for (let z = 152; z <= 178; z++) for (let x = 35; x <= 58; x++) {
    const e = Math.min(x - 35, 58 - x, z - 152, 178 - z), top = G + 5 + Math.min(4, e * 1.4) + noise(x, z, 5, 2) * 1.6;
    if (e >= 1 || x === 36) for (let y = G; y <= top && e > 0; y++) put(x, y, z, air);
    put(x, 13, z, noise(x, z, 6, 4) > 0.5 ? cobble : stone);
  }
  box(36, G, 158, 38, G + 8, 172, air); box(35, G, 158, 35, G + 8, 172, brick); box(36, G, 157, 36, G + 8, 157, log); box(36, G, 173, 36, G + 8, 173, log);
  for (let i = 0; i < 1500; i++) {
    const x = 34 + Math.floor(r() * 26), y = G + Math.floor(r() * 10), z = 150 + Math.floor(r() * 30);
    if (get(x, y, z) !== stone) continue;
    if ([get(x + 1, y, z), get(x - 1, y, z), get(x, y, z + 1), get(x, y, z - 1), get(x, y - 1, z)].some((b) => b === air) && r() < 0.5) put(x, y, z, B(["diamond", "goldOre", "emerald", "coal", "crystal", "diamond"][Math.floor(r() * 6)]));
  }
  for (const [x, z] of [[40, 154], [55, 156], [54, 175], [41, 176]]) for (let y = 0; y < 2 + Math.floor(r() * 3); y++) put(x, G + y, z, B("crystal"));
  for (const z of [156, 165, 174]) put(56, G, z, lamp);
  for (const [x, z] of [[37, 156], [37, 174]]) put(x, G, z, lamp);
  // lanterns set into the project wall and the ceiling above it
  for (const z of [159, 165, 171]) for (const y of [G + 2, G + 6]) put(35, y, z, lamp);
  for (const z of [158, 172]) for (const x of [41, 46]) put(x, G + 8, z, lamp);
  box(39, G + 9, 161, 39, G + 9, 161, lamp); box(39, G + 9, 169, 39, G + 9, 169, lamp);
  for (let z = 138; z < 152; z += 6) { put(45, G + 3, z, lamp); put(51, G + 3, z, lamp); }
  for (const z of [181, 187]) { put(45, G + 2, z, lamp); put(51, G + 2, z, lamp); }
  // ore veins, dripstone and mushrooms
  for (let i = 0; i < 260; i++) { const x = 34 + Math.floor(r2() * 26), y = G + Math.floor(r2() * 10), z = 150 + Math.floor(r2() * 30), k = get(x, y, z); if (![B("diamond"), B("goldOre"), B("emerald"), B("coal")].includes(k)) continue; for (let j = 0; j < 4; j++) { const a = x + Math.floor(r2() * 3) - 1, b = y + Math.floor(r2() * 3) - 1, c = z + Math.floor(r2() * 3) - 1; if (get(a, b, c) === stone) put(a, b, c, k); } }
  for (let z = 151; z < 179; z++) for (let x = 40; x < 59; x++) {
    if (Math.abs(x - 48) < 3) continue;
    for (let y = G + 3; y < G + 13; y++) if (!get(x, y, z) && get(x, y + 1, z) === stone && r2() < 0.09) put(x, y, z, B("drip"));
    if (!get(x, G, z) && r2() < 0.05) put(x, G, z, B(r2() < 0.6 ? "dripUp" : "mushroom"));
  }
  // timber frame at the cave mouth
  for (const x of [45, 51]) box(x, G, 189, x, G + 4, 189, log);
  box(45, G + 5, 189, 51, G + 5, 189, dark); box(46, G, 189, 50, G + 4, 192, air);
  yield 0.2;

  // 3 workshop (open towards the path)
  box(57, G, 116, 68, G + 10, 130, air); box(57, 13, 116, 67, 13, 130, planks);
  box(67, G, 116, 67, G + 5, 130, dark); box(57, G, 116, 67, G + 5, 116, dark); box(57, G, 130, 67, G + 5, 130, dark);
  for (const z of [116, 123, 130]) for (const x of [57, 67]) if (!(z === 123 && x === 57)) box(x, G, z, x, G + 5, z, log);
  for (let i = 0; i < 5; i++) { box(56 + i, G + 6 + i, 115, 68 - i, G + 6 + i, 131, B("clay")); if (i) box(57 + i, G + 5 + i, 117, 67 - i, G + 5 + i, 129, air); }
  for (let i = 0; i < 5; i++) for (let z = 115; z <= 131; z++) { put(56 + i, G + 6 + i, z, B("clayStairs0")); put(68 - i, G + 6 + i, z, B("clayStairs1")); }
  for (const z of [119, 120]) put(66, G, z, B("furnace"));
  put(66, G, 122, B("table")); put(66, G, 126, B("chest")); put(66, G, 127, B("chest")); put(66, G + 1, 120, B("furnace"));
  box(62, G, 128, 64, G, 129, B("hay")); put(63, G + 1, 129, B("hay")); put(60, G, 117, B("log")); put(61, G, 117, B("log")); put(60, G + 1, 117, B("log"));
  put(66, G + 4, 118, lantern); put(66, G + 4, 128, lantern); put(61, G + 4, 123, lantern); put(56, G, 114, B("fence")); put(56, G + 1, 114, lantern); put(56, G, 132, B("fence")); put(56, G + 1, 132, lantern);

  // 4 great wall
  for (let z = 90; z <= 120; z++) {
    const tower = z < 94 || z > 116, top = tower ? 14 : 11;
    for (let x = tower ? 31 : 32; x <= (tower ? 37 : 35); x++) for (let y = 10; y < G + top; y++) put(x, y, z, r() < 0.2 ? mossy : r() < 0.06 ? cobble : brick);
    if (z % 2) { put(tower ? 37 : 35, G + top, z, brick); put(tower ? 31 : 32, G + top, z, brick); }
    for (let x = 36; x < 44; x++) if (get(x, 14, z)) { box(x, 14, z, x, 20, z, air); put(x, 13, z, grass); }
  }
  box(36, G, 96, 36, G + 9, 96, log); box(36, G, 114, 36, G + 9, 114, log);
  for (const z of [97, 113]) put(36, G + 1, z, torch);
  for (const z of [92, 118]) { put(38, G, z, lamp); }

  // 5 and 6 hall: map room, then achievements
  room(38, 13, 58, 58, G + 9, 86, brick, dark, dark);
  box(39, 13, 59, 57, 13, 72, B("deep")); box(39, G, 73, 57, G + 8, 73, brick);
  for (const z of [58, 73, 86]) { box(46, G, z, 50, G + 4, z, air); box(45, G, z, 45, G + 5, z, log); box(51, G, z, 51, G + 5, z, log); box(45, G + 5, z, 51, G + 5, z, log); }
  for (let z = 57; z <= 87; z++) for (let i = 0; i < 6; i++) { put(37 + i, G + 10 + i, z, B("clayStairs0")); put(59 - i, G + 10 + i, z, B("clayStairs1")); if (z === 57 || z === 87) box(38 + i, G + 10 + i, z, 58 - i, G + 10 + i, z, planks); }
  box(42, G + 16, 57, 54, G + 16, 87, B("clay"));
  for (const z of [76, 83]) box(38, G + 3, z, 38, G + 6, z + 1, glass);
  for (let z = 59; z < 86; z++) if (z !== 73) for (let x = 47; x <= 49; x++) put(x, G, z, B("carpet"));
  for (const z of [75, 76, 83, 84]) box(57, G, z, 57, G + 2, z, B("shelf"));
  box(40, G, 84, 43, G + 2, 85, B("shelf")); box(40, G, 74, 42, G, 74, B("table")); put(52, G, 84, B("table"));
  for (const [x, z] of [[42, 78], [54, 82], [54, 76], [42, 83], [42, 61], [54, 61], [42, 70], [54, 70], [48, 65], [42, 65], [55, 79]]) put(x, G + 8, z, lantern);
  for (const z of [60, 71]) for (const x of [40, 56]) box(x, G, z, x, G + 8, z, B("quartz"));
  for (const z of [60, 71]) put(40, G + 3, z, B("gold"));
  put(57, G, 74, B("juke"));

  // 7 village house, open towards the path, with two neighbours
  box(57, G, 41, 69, G + 9, 55, air); box(58, 13, 42, 68, 13, 54, planks);
  box(68, G, 42, 68, G + 4, 54, planks); box(58, G, 42, 68, G + 4, 42, planks); box(58, G, 54, 68, G + 4, 54, planks);
  for (const x of [58, 68]) for (const z of [42, 54]) box(x, G, z, x, G + 4, z, log);
  for (let i = 0; i < 6; i++) box(57, G + 5 + i, 41 + i, 69, G + 5 + i, 55 - i, dark);
  for (let i = 1; i < 6; i++) box(58, G + 4 + i, 42 + i, 68, G + 4 + i, 54 - i, i === 1 ? air : planks);
  for (let i = 0; i < 6; i++) for (let x = 57; x <= 69; x++) { put(x, G + 5 + i, 41 + i, B("darkStairs2")); put(x, G + 5 + i, 55 - i, B("darkStairs3")); }
  box(68, G + 1, 45, 68, G + 2, 46, glass); box(68, G + 1, 50, 68, G + 2, 51, glass);
  put(66, G, 53, B("red")); put(65, G, 53, B("red")); put(67, G, 53, B("wool")); box(67, G, 43, 67, G + 3, 43, B("shelf")); box(65, G, 43, 66, G + 1, 43, B("shelf")); put(67, G, 48, B("chest"));
  put(64, G, 48, dark); put(66, G + 3, 44, lantern); put(66, G + 3, 52, lantern); for (let x = 61; x < 67; x++) for (const z of [47, 49]) put(x, G, z, B("carpet"));
  const hut = (x: number, z: number) => { for (let a = x - 1; a < x + 8; a++) for (let b = z - 1; b < z + 8; b++) { box(a, 14, b, a, 30, b, air); for (let y = heights[b * W + a]; y < 14; y++) put(a, y, b, grass); } room(x, 13, z, x + 6, G + 4, z + 6, cobble, planks, planks); for (let i = 0; i < 4; i++) box(x - 1 + i, G + 4 + i, z - 1, x + 7 - i, G + 4 + i, z + 7, B("clay")); for (let i = 0; i < 4; i++) for (let b = z - 1; b <= z + 7; b++) { put(x - 1 + i, G + 4 + i, b, B("clayStairs0")); put(x + 7 - i, G + 4 + i, b, B("clayStairs1")); } for (const b of [z, z + 6]) for (const a of [x, x + 6]) box(a, G, b, a, G + 3, b, log); put(x + 6, G, z + 3, B("doorBottom")); put(x + 6, G + 1, z + 3, B("doorTop")); put(x + 7, G + 3, z + 3, lantern); put(x + 6, G + 2, z + 1, glass); put(x + 6, G + 2, z + 5, glass); put(x + 3, G + 2, z + 3, lamp); };
  hut(29, 48);
  for (const [x, z] of [[45, 56], [51, 42], [45, 30]]) { put(x, G, z, B("fence")); put(x, G + 1, z, lantern); }
  // well
  box(38, G, 45, 43, 22, 50, air); box(38, 13, 45, 43, 13, 50, grass); box(39, 11, 46, 42, G, 49, cobble); box(40, 12, 47, 41, 13, 48, B("water")); box(40, G, 47, 41, G, 48, air);
  for (const x of [39, 42]) for (const z of [46, 49]) box(x, G + 1, z, x, G + 2, z, B("fence")); box(39, G + 3, 46, 42, G + 3, 49, B("slab"));
  // wheat field
  for (let z = 30; z <= 37; z++) for (let x = 59; x <= 67; x++) { const edge = z === 30 || z === 37 || x === 59 || x === 67; box(x, 14, z, x, 24, z, air); put(x, 13, z, edge ? grass : z === 34 ? B("water") : B("farmland")); if (edge) put(x, G, z, B("fence")); else if (z !== 34) put(x, G, z, B("wheat")); }
  put(59, G, 34, air); put(59, G + 1, 37, lantern); put(58, G, 31, B("hay")); put(58, G, 30, B("hay")); put(58, G + 1, 30, B("hay"));
  yield 0.3;

  // 8 giant tree
  const tx = 31, tz = 34;
  for (let y = 10; y < 38; y++) { const R = y < 16 ? 3.6 : y < 19 ? 2.8 : 2.2; for (let x = tx - 4; x <= tx + 4; x++) for (let z = tz - 4; z <= tz + 4; z++) if (Math.hypot(x - tx, z - tz) <= R) put(x, y, z, log); }
  for (let y = 26; y < 50; y++) { const k = (y - 37) / 12, R = Math.sqrt(Math.max(0, 1 - k * k)) * 13; for (let x = tx - 14; x <= tx + 14; x++) for (let z = tz - 14; z <= tz + 14; z++) { const q = Math.hypot(x - tx, z - tz) + noise(x + y * 7, z, 4, 8) * 4; if (q < R && q > R - 4.5 && !get(x, y, z)) put(x, y, z, B(noise(x, z + y * 3, 5, 6) > 0.62 ? "pink" : "leaves")); } }
  for (let i = 0; i < 4; i++) for (let k = 0; k < 9; k++) { const a = i * 1.57 + 0.5; put(Math.round(tx + Math.cos(a) * k), 28 + Math.floor(k / 2), Math.round(tz + Math.sin(a) * k), log); }
  for (const [x, y, z] of [[34, 22, 44], [41, 28, 34], [33, 23, 22], [40, 29, 40], [27, 24, 44]]) { for (let k = y + 1; k < 34 && !get(x, k, z); k++) put(x, k, z, B("fence")); put(x, y, z, lantern); }
  for (const z of [41, 36, 31, 26]) for (let y = 22; y < 40 && !get(37, y, z); y++) put(37, y, z, B("fence")); // ropes for the contact signs
  for (let z = 28; z <= 40; z++) for (let x = 35; x < 46; x++) { box(x, 14, z, x, 18, z, air); if (get(x, 13, z) !== path) put(x, 13, z, grass); }

  // 9 campfire by the pond
  for (let z = 0; z < 27; z++) for (let x = 36; x < 62; x++) { box(x, 14, z, x, 26, z, air); if (z >= shore(x)) box(x, 11, z, x, 13, z, grass); }
  put(44, G, 18, B("fire")); for (const [x, z] of [[42, 17], [42, 18], [44, 20], [45, 20]]) put(x, G, z, log);

  put(53, G, 19, B("juke")); put(58, G, 20, B("hay"));
  for (const [x, z] of [[39, 17], [59, 18]]) { put(x, G, z, B("fence")); put(x, G + 1, z, lantern); }
  // a small jetty into the lake
  for (let z = 6; z < 13; z++) for (let x = 53; x <= 54; x++) put(x, G, z, B("slab")); for (const z of [6, 9]) { box(55, 10, z, 55, G, z, B("fence")); put(55, G + 1, z, lantern); }
  // pond and ruins in the Overworld
  for (let z = 193; z < 205; z++) for (let x = 31; x < 45; x++) { const q = Math.hypot((x - 38) / 5.6, (z - 199) / 4) + noise(x, z, 3, 15) * 0.3; if (q < 1.5) { box(x, 14, z, x, 22, z, air); put(x, 13, z, grass); } if (q < 1) { put(x, 13, z, B("water")); put(x, 12, z, B("gravel")); } else if (q < 1.16) put(x, 13, z, B("sand")); }
  for (let z = 196; z < 204; z++) for (let x = 57; x < 65; x++) { box(x, 14, z, x, 24, z, air); put(x, 13, z, r2() < 0.35 ? (r2() < 0.5 ? cobble : mossy) : grass); const wall = x === 57 || x === 64 || z === 196 || z === 203; if (wall) box(x, G, z, x, G - 1 + Math.floor(r2() * r2() * 6), z, r2() < 0.5 ? mossy : brick); }
  for (const [x, z] of [[57, 196], [64, 196], [57, 203]]) box(x, G, z, x, G + 4, z, B("quartz"));
  // snow
  const snowy = B("snowGrass");
  for (let x = 0; x < W; x++) for (let z = 0; z < 32; z++) if (z < snowline(x)) for (let y = 10; y < 44; y++) { const b = get(x, y, z); if (b === grass || b === path) put(x, y, z, snowy); }
  // spruces framing the lake
  const spruce = (x: number, z: number, t: number) => {
    let g = 13; while (g < H - 1 && get(x, g + 1, z)) g++; if (get(x, g, z) === B("water") || g + t > H - 3) return;
    const L = B("snowLeaves"), R = [0, 1, 1, 2, 1, 2, 3, 2, 3, 3, 2, 4, 3, 4];
    for (let y = 1; y <= t; y++) { const k = t - y, q = y < 2 ? 0 : R[Math.min(k, 13)]; for (let i = -q; i <= q; i++) for (let j = -q; j <= q; j++) if (Math.abs(i) + Math.abs(j) <= q + (q > 1 ? 1 : 0) && !get(x + i, g + y, z + j)) put(x + i, g + y, z + j, L); if (k > 0) put(x, g + y, z, B("spruce")); }
  };
  for (const [x, z, t] of [[33, 12, 13], [29, 8, 12], [36, 9, 9], [63, 12, 14], [67, 7, 12], [60, 9, 9], [26, 14, 11], [70, 13, 12], [38, 23, 10], [59, 24, 11], [64, 19, 12], [33, 20, 9]]) spruce(x, z, t);

  // mining patch, fenced on two sides
  for (let z = MINE.z0 - 1; z <= MINE.z1 + 1; z++) for (let x = MINE.x0 - 1; x <= MINE.x1 + 1; x++) { box(x, 14, z, x, 24, z, air); put(x, 13, z, cobble); }
  fillMine();
  for (let z = MINE.z0 - 1; z <= MINE.z1 + 1; z++) put(MINE.x1 + 1, G, z, B("fence"));
  for (let x = MINE.x0 - 1; x <= MINE.x1; x++) put(x, G, MINE.z0 - 1, B("fence"));
  put(MINE.x0 - 1, G + 1, MINE.z0 - 1, torch); put(MINE.x1 + 1, G + 1, MINE.z1 + 1, torch);

  // trees, flowers, grass
  const clear = (x: number, z: number) => { const d = Math.abs(x - 48); return d < 7 || (z > 86 && z < 124 && x > 26 && x < 46) || (z > 112 && z < 134 && x > 52 && x < 72) || (z > 54 && z < 90 && x > 33 && x < 63) || (z > 38 && z < 58 && x > 53 && x < 73) || (z > 44 && z < 60 && x > 25 && x < 40) || (z > 16 && z < 52 && x > 14 && x < 48 && Math.hypot(x - tx, z - tz) < 15) || (z > 5 && z < 25 && x > 34 && x < 62) || (x > 50 && x < 63 && z > 209 && z < 222) || (z > 150 && z < 206 && x > 16 && x < 82) || (z > 26 && z < 47 && x > 44 && x < 68); };
  for (let i = 0; i < 560; i++) { const x = 3 + Math.floor(r() * (W - 6)), z = 3 + Math.floor(r() * (D - 6)); const ground = get(x, heights[z * W + x], z); if (clear(x, z) || (ground !== grass && ground !== snowy && !(ground === snow && z < 62))) continue; let near = false; for (let a = -3; a <= 3 && !near; a++) for (let b = -3; b <= 3; b++) { const k = get(x + a, heights[z * W + x] + 2, z + b); if (k === log || k === B("birch") || k === B("spruce")) { near = true; break; } } if (!near && ground !== grass) spruce(x, z, 7 + Math.floor(r2() * 6)); else if (!near) tree(x, z, r, z > 190 ? (r() < 0.35 ? 1 : 0) : z < 62 ? (r() < 0.35 ? 2 : 0) : r() < 0.2 ? 1 : 0); }
  const small = ["tall", "tall", "tall", "tall", "tall", "poppy", "daisy", "corn"];
  for (let z = 1; z < D - 1; z++) for (let x = 1; x < W - 1; x++) { const h = heights[z * W + x]; if (get(x, h, z) === grass && !get(x, h + 1, z) && r() < 0.16) put(x, h + 1, z, B(small[Math.floor(r() * small.length)])); }
  for (let z = 1; z < 32; z++) for (let x = 1; x < W - 1; x++) { let y = 13; while (y < H - 1 && get(x, y + 1, z)) y++; if (get(x, y, z) !== snowy || Math.hypot(x - 48, z - 19) < 9) continue; const k = r2(); if (k < 0.07) put(x, y + 1, z, B("frost")); else if (k < 0.1) put(x, y + 1, z, B("fern")); else if (k < 0.2) put(x, y + 1, z, B("snowSlab")); }
  yield 0.35;
}
