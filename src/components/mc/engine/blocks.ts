/** Block types and their 16×16 textures. All textures are original and drawn here at start-up: nothing is downloaded. */
type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/** Small seeded random generator, so the world looks the same on every visit. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

type Px = (x: number, y: number) => string | null; // y 0 = top row; null = see-through
const layers: { name: string; px: Px }[] = [];
const L: Record<string, number> = {};
const add = (name: string, make: (r: () => number) => Px) => { L[name] = layers.length; layers.push({ name, px: make(rng(layers.length * 977 + 5)) }); };
/** Speckled surface: picks from a palette, weighted to the first entries. */
const speck = (pal: string[], r: () => number): Px => { const g = Array.from({ length: 256 }, () => pal[Math.floor(r() * r() * pal.length)]); return (x, y) => g[y * 16 + x]; };

const STONE = ["#7f8084", "#777a7e", "#888a8d", "#6f7175", "#909295"], DIRT = ["#86603f", "#7a5637", "#916a48", "#6b4a2f", "#9b7552"], GRASS = ["#6fae45", "#65a33d", "#7aba4f", "#5b9636", "#86c65b"];
const planks = (a: string, b: string, c: string, line: string) => (r: () => number): Px => {
  const g = speck([a, a, b, c], r);
  return (x, y) => (y % 4 === 3 ? line : x === ((y >> 2) % 2 ? 4 : 11) ? line : g((x * 3) & 15, (y >> 2) * 5 & 15 ^ (x >> 2)));
};
const bricks = (pal: string[], mortar: string, w: number, h: number) => (r: () => number): Px => {
  const g = speck(pal, r);
  return (x, y) => { const row = Math.floor(y / h), ox = (x + (row % 2) * (w / 2)) % w; return y % h === h - 1 || ox === w - 1 ? mortar : ox === 0 || y % h === 0 ? pal[pal.length - 1] : g(x, y); };
};
const ore = (a: string, b: string) => (r: () => number): Px => {
  const base = speck(STONE, r), pts = [[3, 3], [10, 2], [6, 8], [12, 9], [2, 12], [9, 13]];
  return (x, y) => { for (const [px, py] of pts) { const d = Math.abs(x - px) + Math.abs(y - py); if (d === 0) return b; if (d === 1 || (d === 2 && (x + y) % 3 === 0)) return a; } return base(x, y); };
};
const bark = (pal: string[]) => (r: () => number): Px => { const g = Array.from({ length: 64 }, () => pal[Math.floor(r() * pal.length)]); return (x, y) => g[(x * 5 + (y >> 2) * 11 + (x % 3)) & 63]; };
const rings = (rim: string, a: string, b: string): Px => (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return d > 6.6 ? rim : Math.floor(d) % 2 ? a : b; };
const leaf = (pal: string[], holes: number) => (r: () => number): Px => { const g = speck(pal, r), h = Array.from({ length: 256 }, () => r() < holes); return (x, y) => (h[y * 16 + x] ? null : g(x, y)); };

add("grassTop", (r) => speck(GRASS, r));
add("grassSide", (r) => { const d = speck(DIRT, r), g = speck(GRASS, r), edge = Array.from({ length: 16 }, () => 2 + Math.floor(r() * 3)); return (x, y) => (y <= edge[x] ? g(x, y) : d(x, y)); });
add("dirt", (r) => speck(DIRT, r));
add("stone", (r) => speck(STONE, r));
add("cobble", (r) => { const g = speck(STONE, r); return (x, y) => { const c = (Math.floor((x + (y >> 2) * 3) / 5) + (y >> 2)) % 2; return (x + (y >> 2) * 3) % 5 === 0 || y % 4 === 3 ? "#54565a" : c ? g(x, y) : "#94969a"; }; });
add("planks", planks("#b98d57", "#c39862", "#ae824d", "#8a6438"));
add("darkPlanks", planks("#6b4728", "#755030", "#603f22", "#432a14"));
add("logSide", bark(["#6b5030", "#5d4527", "#7a5c38", "#523c20"]));
add("logTop", () => rings("#6b5030", "#b7925c", "#a5804c"));
add("birchSide", (r) => { const g = speck(["#e6e4dc", "#dcdad1", "#f0eee7"], r), m = Array.from({ length: 64 }, () => r() < 0.12); return (x, y) => (m[((y * 5) & 7) * 8 + (x >> 1)] ? "#3b3a37" : g(x, y)); });
add("leaves", leaf(["#4c8a33", "#437d2c", "#579a3b", "#386c24"], 0.17));
add("birchLeaves", leaf(["#83a94a", "#779d40", "#90b757", "#6a8e36"], 0.17));
add("pinkLeaves", leaf(["#f2a9c4", "#ea97b6", "#f8c0d5", "#dd83a6"], 0.15));
add("sand", (r) => speck(["#e0d3a2", "#d8ca97", "#e8dcaf", "#cfc08b"], r));
add("gravel", (r) => speck(["#8a8482", "#7b7574", "#989290", "#6a6463", "#a39c99"], r));
add("pathTop", (r) => speck(["#a98a57", "#9f804e", "#b39463", "#927445"], r));
add("stoneBrick", bricks(["#7d7f83", "#76787c", "#85878b", "#9a9ca0"], "#55575b", 16, 8));
add("mossyBrick", (r) => { const b = bricks(["#7d7f83", "#76787c", "#85878b", "#9a9ca0"], "#55575b", 16, 8)(r), m = Array.from({ length: 256 }, () => r()); return (x, y) => (m[(y >> 1) * 16 + (x >> 1)] < 0.24 ? (m[y * 16 + x] < 0.5 ? "#5d7a3c" : "#6b8a47") : b(x, y)); });
add("brick", bricks(["#a2543f", "#964b38", "#ad5e48", "#b86a53"], "#b3a79c", 8, 4));
add("glass", () => (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? "#d5ecf2" : (x === y + 2 && x < 8) || (x === y - 5 && x > 8) ? "#ffffff" : null));
add("water", (r) => speck(["#3f76e4", "#3a70dc", "#467eea", "#5189ef"], r));
add("coalOre", ore("#3a3b3e", "#232427"));
add("goldOre", ore("#f0c33c", "#fff0a0"));
add("diamondOre", ore("#4fdbd6", "#c4fffb"));
add("emeraldOre", ore("#2fc566", "#a6ffc4"));
add("goldBlock", (r) => { const g = speck(["#f7d14a", "#f2c63a", "#fbdc66"], r); return (x, y) => (x === 0 || y === 0 ? "#fff1a6" : x === 15 || y === 15 ? "#bd8a1e" : g(x, y)); });
add("quartz", (r) => { const g = speck(["#f1ede6", "#ece7df", "#f7f4ef"], r); return (x, y) => (x === 15 || y === 15 ? "#cfc8bd" : g(x, y)); });
add("lamp", (r) => { const g = speck(["#ffd98a", "#ffcf70", "#ffe6ad", "#ffc557"], r); return (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? "#6b4a26" : x === 7 || x === 8 ? "#fff3cf" : g(x, y)); });
add("shelf", (r) => { const books = Array.from({ length: 32 }, () => ["#a33c32", "#3b6ea8", "#4b8a3f", "#c89b3c", "#7a4a8c", "#d8d2c2"][Math.floor(r() * 6)]); return (x, y) => (y === 0 || y === 15 || y === 7 || y === 8 ? "#a37a48" : (y === 1 || y === 9) && x % 3 === 0 ? "#3a2815" : books[(y > 8 ? 16 : 0) + (x >> 1)]); });
add("tableTop", () => (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? "#5a3b1d" : x % 5 === 0 || y % 5 === 0 ? "#6f4a26" : "#c0935a"));
add("tableSide", () => (x, y) => (y < 3 ? "#5a3b1d" : (x > 2 && x < 6 && y > 5 && y < 12) || (x > 9 && x < 13 && y > 4 && y < 7) || (x === 11 && y >= 7 && y < 13) ? "#9a9ca0" : y % 4 === 3 ? "#7a562f" : "#a77d4a"));
add("furnaceFront", (r) => { const g = speck(STONE, r); return (x, y) => (y > 8 && y < 14 && x > 3 && x < 12 ? (y > 11 ? "#ffcf4a" : y > 10 ? "#ff8a2a" : "#2a1a12") : y > 2 && y < 6 && x > 3 && x < 12 ? "#3a3b3e" : x === 0 || y === 0 || x === 15 || y === 15 ? "#5a5c60" : g(x, y)); });
add("furnaceSide", (r) => { const g = speck(STONE, r); return (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? "#5a5c60" : g(x, y)); });
add("chestFront", () => (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 || y === 6 ? "#3c2812" : x > 5 && x < 10 && y > 3 && y < 10 ? "#c9ccd1" : y % 3 === 0 ? "#8f622d" : "#a4722f"));
add("chestSide", () => (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 || y === 6 ? "#3c2812" : y % 3 === 0 ? "#8f622d" : "#a4722f"));
add("wool", (r) => speck(["#e9ecec", "#dfe3e3", "#f2f4f4"], r));
add("redWool", (r) => speck(["#a92c26", "#9e2721", "#b5342d"], r));
add("blueWool", (r) => speck(["#3a53b0", "#344ba3", "#435dbd"], r));
add("hayTop", () => rings("#b88f1f", "#e0bd3a", "#caa52c"));
add("haySide", () => (x, y) => (y === 4 || y === 11 ? "#a8492c" : (x + (y >> 2)) % 3 ? "#d9b534" : "#b9931f"));
add("jukeTop", () => (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? "#4a2e17" : y > 6 && y < 9 && x > 3 && x < 12 ? "#120c08" : "#8a5c36"));
add("jukeSide", () => (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? "#4a2e17" : (x + y) % 6 === 0 ? "#6b4526" : "#8a5c36"));
add("deep", (r) => speck(["#4b4c52", "#44454b", "#54555b", "#3b3c42"], r));
add("crystal", (r) => { const g = speck(["#a678e2", "#9466d4", "#bb92f0", "#d4b6ff"], r); return (x, y) => ((x + y) % 7 === 0 ? "#e8d5ff" : g(x, y)); });
add("snow", (r) => speck(["#f6fafc", "#eef4f8", "#ffffff"], r));
add("terracotta", (r) => speck(["#a75d42", "#9f573d", "#b0654a"], r));
add("tallGrass", (r) => { const h = Array.from({ length: 16 }, (_, x) => (x % 2 ? 4 + Math.floor(r() * 9) : 0)), g = speck(GRASS, r); return (x, y) => (15 - y < h[x] || (15 - y < h[x ^ 1] / 2) ? g(x, y) : null); });
const flower = (petal: string, mid: string) => (): Px => (x, y) => { const d = Math.abs(x - 7.5) + Math.abs(y - 5.5); return d < 1.5 ? mid : d < 3.6 ? petal : (x === 7 || x === 8) && y > 7 ? "#4c8a33" : (x === 5 || x === 10) && y > 11 ? "#579a3b" : null; };
add("poppy", flower("#d8352c", "#3a1512"));
add("daisy", flower("#ffffff", "#f7d14a"));
add("cornflower", flower("#5b7bea", "#2f4aa8"));
add("torch", () => (x, y) => (x < 7 || x > 8 ? null : y < 6 ? null : y < 8 ? "#fff3b8" : y < 9 ? "#ffb52e" : "#7a5a34"));
add("flame", (r) => { const n = Array.from({ length: 16 }, () => r() * 4); return (x, y) => { const h = 13 - Math.abs(x - 7.5) * 1.5 + n[x], k = 15 - y; return k > h ? null : k > h - 3 ? "#e8622a" : k > h - 7 ? "#ffa62e" : "#fff0a0"; }; });
// snow country
const SPRUCE = ["#2f5a35", "#284e2e", "#37673d", "#214327"];
add("snowSide", (r) => { const d = speck(DIRT, r), g = speck(["#f6fafc", "#e9f1f7", "#ffffff"], r), edge = Array.from({ length: 16 }, () => 3 + Math.floor(r() * 3)); return (x, y) => (y <= edge[x] ? g(x, y) : d(x, y)); });
add("spruceSide", bark(["#4a3220", "#3f2a1a", "#553a26", "#352214"]));
add("spruceLeaves", leaf(SPRUCE, 0.13));
add("snowLeaves", (r) => { const g = speck(SPRUCE, r), s = speck(["#f3f8fc", "#e2ecf5", "#ffffff"], r), h = Array.from({ length: 256 }, () => r()), edge = Array.from({ length: 16 }, () => 3 + Math.floor(r() * 6)); return (x, y) => (y <= edge[x] ? s(x, y) : h[y * 16 + x] < 0.12 ? null : h[(y >> 1) * 16 + (x >> 1)] < 0.3 ? s(x, y) : g(x, y)); });
add("frostGrass", (r) => { const h = Array.from({ length: 16 }, (_, x) => (x % 2 ? 4 + Math.floor(r() * 9) : 0)), g = speck(["#dfeaf4", "#c9dbea", "#f2f8fd"], r); return (x, y) => (15 - y < h[x] || (15 - y < h[x ^ 1] / 2) ? g(x, y) : null); });
add("fern", (r) => { const g = speck([...SPRUCE, "#dfeaf4"], r); return (x, y) => { const k = 15 - y, d = Math.abs(x - 7.5); return k < 13 && d < 1 + ((k * 5) % 4) * 1.5 + (13 - k) * 0.25 ? g(x, y) : null; }; });
// houses, farm, cave
add("lantern", () => (x, y) => (x === 5 || x === 10 || y === 15 || y === 9 ? "#3b3f47" : y < 9 ? "#4a4f59" : x === 7 || x === 8 ? "#fff6d8" : "#ffc55c"));
add("farmland", (r) => { const g = speck(["#5b3d26", "#4f3420", "#65452c"], r); return (x, y) => (y % 4 === 0 ? "#3d2817" : g(x, y)); });
add("wheat", (r) => { const h = Array.from({ length: 16 }, () => 10 + Math.floor(r() * 5)); return (x, y) => { const k = 15 - y; return x % 3 === 2 || k > h[x] ? null : k > h[x] - 5 ? ((x + y) % 2 ? "#e2c04a" : "#c9a233") : "#8f9a38"; }; });
const door = (top: boolean) => (): Px => (x, y) => (x === 0 || x === 15 || (top ? y === 0 : y === 15) ? "#7a562f" : top && y > 2 && y < 10 && x > 2 && x < 13 ? (x === 7 || x === 8 || y === 6 ? "#7a562f" : "#cfe6ec") : !top && y === 3 && x > 11 ? "#3b3f47" : (x % 5 === 0 ? "#a77d4a" : "#b98d57"));
add("doorTop", door(true)); add("doorBottom", door(false));
const spike = (down: boolean) => (r: () => number): Px => { const g = speck(["#8c6f5c", "#7d6251", "#9a7d69", "#6c5445"], r); return (x, y) => { const k = down ? y : 15 - y; return Math.abs(x - 7.5) < 4.6 - k * 0.29 ? g(x, y) : null; }; };
add("drip", spike(true)); add("dripUp", spike(false));
add("mushroom", () => (x, y) => (y > 4 && y < 10 && Math.abs(x - 7.5) < 5 - (y < 6 ? 2 : 0) ? ((x * 3 + y * 5) % 7 === 0 ? "#ffffff" : "#c8362c") : y >= 10 && (x === 7 || x === 8) ? "#e8dfd0" : null));
for (let i = 0; i < 4; i++) add(`crack${i}`, (r) => { const m = Array.from({ length: 256 }, () => r()); return (x, y) => { const d = Math.abs(x - 7.5 + Math.sin(y * 1.3) * 3) * Math.abs(y - 7.5 + Math.cos(x * 1.1) * 3); return d < 1.2 + i * 2.6 && m[y * 16 + x] < 0.85 ? "#1a1a1a" : null; }; });

/** All layers as one RGBA buffer, ready for a WebGL2 texture array. */
export function drawTextures() {
  const data = new Uint8Array(layers.length * 1024);
  layers.forEach(({ px }, l) => {
    // Average colour under see-through pixels, so smaller mip levels don't get dark fringes.
    let n = 0; const avg = [0, 0, 0];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const c = px(x, y); if (c) { hex(c).forEach((v, i) => (avg[i] += v)); n++; } }
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const c = px(x, y), o = l * 1024 + ((15 - y) * 16 + x) * 4, v = c ? hex(c) : avg.map((a) => a / n);
      data[o] = v[0]; data[o + 1] = v[1]; data[o + 2] = v[2]; data[o + 3] = c ? 255 : 0;
    }
  });
  return { data, count: layers.length };
}
/** Average colour of a layer, for the minimap. */
export function layerColour(l: number): RGB { const s = [0, 0, 0]; let n = 0; for (let y = 1; y < 16; y += 4) for (let x = 1; x < 16; x += 4) { const c = layers[l].px(x, y); if (c) { hex(c).forEach((v, i) => (s[i] += v)); n++; } } return s.map((v) => v / n) as RGB; }
export const layer = (n: string) => { if (L[n] === undefined) throw new Error(`no texture ${n}`); return L[n]; };

export type Shape = "cube" | "cross" | "torch" | "slab" | "post" | "fire" | "water" | "carpet" | "stairs" | "lantern" | "door";
export type Block = { name: string; top: number; bottom: number; side: number; front: number; face: number; shape: Shape; solid: boolean; opaque: boolean; cut: boolean; glow: number; wave: number; /** stops light, even if it is not a full cube */ dim: boolean };
export const BLOCKS: Block[] = [];
const id: Record<string, number> = {};
const def = (key: string, name: string, top: string, o: { side?: string; bottom?: string; front?: string; face?: number; shape?: Shape; cut?: boolean; glow?: number; wave?: number } = {}) => {
  id[key] = BLOCKS.length;
  const shape = o.shape ?? "cube", side = o.side ?? top;
  BLOCKS.push({ name, top: layer(top), side: layer(side), bottom: layer(o.bottom ?? top), front: layer(o.front ?? side), face: o.face ?? -1, shape, solid: shape === "cube" || shape === "slab" || shape === "post" || shape === "stairs" || shape === "door", dim: (shape === "cube" && !o.cut) || shape === "stairs", opaque: shape === "cube" && !o.cut, cut: !!o.cut || shape !== "cube", glow: o.glow ?? 0, wave: o.wave ?? 0 });
};
def("air", "", "stone", { shape: "carpet" }); BLOCKS[0].solid = false;
def("grass", "Grass Block", "grassTop", { side: "grassSide", bottom: "dirt" });
def("dirt", "Dirt", "dirt"); def("stone", "Stone", "stone"); def("cobble", "Cobblestone", "cobble"); def("planks", "Oak Planks", "planks"); def("dark", "Dark Oak Planks", "darkPlanks");
def("log", "Oak Log", "logTop", { side: "logSide" }); def("birch", "Birch Log", "logTop", { side: "birchSide" });
def("leaves", "Oak Leaves", "leaves", { cut: true, wave: 1 }); def("birchLeaves", "Birch Leaves", "birchLeaves", { cut: true, wave: 1 }); def("pink", "Blossom Leaves", "pinkLeaves", { cut: true, wave: 1 });
def("sand", "Sand", "sand"); def("gravel", "Gravel", "gravel"); def("path", "Dirt Path", "pathTop", { side: "dirt", bottom: "dirt" });
def("brick", "Stone Bricks", "stoneBrick"); def("mossy", "Mossy Stone Bricks", "mossyBrick"); def("clay", "Bricks", "brick"); def("glass", "Glass", "glass", { cut: true });
def("water", "Water", "water", { shape: "water" });
def("coal", "Coal Ore", "coalOre"); def("goldOre", "Gold Ore", "goldOre", { glow: 3 }); def("diamond", "Diamond Ore", "diamondOre", { glow: 6 }); def("emerald", "Emerald Ore", "emeraldOre", { glow: 4 });
def("gold", "Block of Gold", "goldBlock"); def("quartz", "Block of Quartz", "quartz"); def("lamp", "Glowstone", "lamp", { glow: 15 }); def("shelf", "Bookshelf", "planks", { side: "shelf" });
def("table", "Crafting Table", "tableTop", { side: "tableSide", bottom: "planks" }); def("furnace", "Furnace", "furnaceSide", { front: "furnaceFront", face: 1, glow: 11 });
def("chest", "Chest", "chestSide", { front: "chestFront", face: 1 }); def("wool", "White Wool", "wool"); def("red", "Red Wool", "redWool"); def("blue", "Blue Wool", "blueWool");
def("hay", "Hay Bale", "hayTop", { side: "haySide" }); def("juke", "Jukebox", "jukeTop", { side: "jukeSide" }); def("deep", "Deep Stone", "deep"); def("crystal", "Crystal", "crystal", { glow: 8 });
def("snow", "Snow Block", "snow"); def("terracotta", "Terracotta", "terracotta");
def("tall", "Tall Grass", "tallGrass", { shape: "cross", wave: 3 }); def("poppy", "Poppy", "poppy", { shape: "cross", wave: 3 }); def("daisy", "Daisy", "daisy", { shape: "cross", wave: 3 }); def("corn", "Cornflower", "cornflower", { shape: "cross", wave: 3 });
def("torch", "Torch", "torch", { shape: "torch", glow: 14 }); def("fire", "Campfire", "flame", { shape: "fire", glow: 15, side: "logSide" });
def("slab", "Oak Slab", "planks", { shape: "slab" }); def("darkSlab", "Dark Oak Slab", "darkPlanks", { shape: "slab" }); def("fence", "Oak Fence", "planks", { shape: "post" });
def("snowGrass", "Snowy Grass", "snow", { side: "snowSide", bottom: "dirt" }); def("spruce", "Spruce Log", "logTop", { side: "spruceSide" });
def("spruceLeaves", "Spruce Leaves", "spruceLeaves", { cut: true, wave: 1 }); def("snowLeaves", "Snowy Spruce Leaves", "snow", { side: "snowLeaves", bottom: "spruceLeaves", cut: true, wave: 1 });
def("frost", "Frosted Grass", "frostGrass", { shape: "cross", wave: 3 }); def("fern", "Fern", "fern", { shape: "cross", wave: 3 }); def("snowSlab", "Snow", "snow", { shape: "slab" });
def("lantern", "Lantern", "lantern", { shape: "lantern", glow: 15 }); def("farmland", "Farmland", "farmland", { side: "dirt", bottom: "dirt" }); def("wheat", "Wheat", "wheat", { shape: "cross", wave: 3 });
def("doorTop", "Oak Door", "doorTop", { shape: "door" }); def("doorBottom", "Oak Door", "doorBottom", { shape: "door" });
def("drip", "Dripstone", "drip", { shape: "cross" }); def("dripUp", "Dripstone", "dripUp", { shape: "cross" }); def("mushroom", "Red Mushroom", "mushroom", { shape: "cross", glow: 3 });
// stairs: the number is the side that is high (0 +x, 1 -x, 2 +z, 3 -z)
for (let i = 0; i < 4; i++) { def(`clayStairs${i}`, "Brick Stairs", "brick", { shape: "stairs", face: i }); def(`darkStairs${i}`, "Dark Oak Stairs", "darkPlanks", { shape: "stairs", face: i }); }
def("carpet", "Red Carpet", "redWool", { shape: "carpet" });
export type BlockKey = string;
export const B = (k: BlockKey) => { const v = id[k]; if (v === undefined) throw new Error(`no block ${k}`); return v; };
