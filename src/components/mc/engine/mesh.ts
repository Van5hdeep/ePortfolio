import * as THREE from "three";
import { BLOCKS, layer, rng } from "./blocks";
import { D, H, W, blocks, get, idx, inside } from "./world";

/** Light per cell: high 4 bits sky, low 4 bits torches. */
const light = new Uint8Array(W * H * D);
export const lightAt = (x: number, y: number, z: number) => (inside(x, y, z) ? light[idx(x, y, z)] : 0xf0);
export const SUN = new THREE.Vector3(0.5, 0.78, 0.5).normalize();

const STEP = [1, -1, W * D, -W * D, W, -W];
/** Spread light outwards from everything already lit. */
function* flood(shift: 0 | 4) {
  let q: number[] = [];
  const mask = shift ? 0xf0 : 0x0f, keep = shift ? 0x0f : 0xf0;
  for (let i = 0; i < light.length; i++) if ((light[i] & mask) >> shift > 1) q.push(i);
  while (q.length) {
    const next: number[] = [];
    for (const i of q) {
      const v = ((light[i] & mask) >> shift) - 1;
      if (v <= 0) continue;
      const x = i % W;
      for (let k = 0; k < 6; k++) {
        if ((k === 0 && x === W - 1) || (k === 1 && x === 0)) continue;
        const j = i + STEP[k];
        if (j < 0 || j >= light.length || BLOCKS[blocks[j]].dim || (light[j] & mask) >> shift >= v) continue;
        light[j] = (light[j] & keep) | (v << shift);
        next.push(j);
      }
    }
    q = next;
    yield;
  }
}
export function* computeLight(): Generator<void> {
  light.fill(0);
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    let v = 15;
    for (let y = H - 1; y >= 0 && v > 0; y--) { const b = BLOCKS[blocks[idx(x, y, z)]]; if (b.dim) break; if (b.cut && b.shape === "cube" && b.name !== "Glass") v = Math.max(0, v - 2); light[idx(x, y, z)] = v << 4; }
  }
  yield;
  for (let i = 0; i < blocks.length; i++) { const g = BLOCKS[blocks[i]].glow; if (g) light[i] = (light[i] & 0xf0) | g; }
  yield* flood(4);
  yield* flood(0);
}
/** After a block is broken: its cell takes light from its neighbours. */
export function relight(x: number, y: number, z: number) {
  let s = 0, t = 0;
  for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const l = lightAt(x + a, y + b, z + c); s = Math.max(s, l >> 4); t = Math.max(t, l & 15); }
  light[idx(x, y, z)] = (Math.max(0, s - (s === 15 ? 0 : 1)) << 4) | Math.max(0, t - 1);
}

type V3 = [number, number, number];
type Face = { n: V3; o: V3; u: V3; v: V3 };
const FACES: Face[] = [
  { n: [1, 0, 0], o: [1, 0, 1], u: [0, 0, -1], v: [0, 1, 0] }, { n: [-1, 0, 0], o: [0, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], o: [0, 1, 1], u: [1, 0, 0], v: [0, 0, -1] }, { n: [0, -1, 0], o: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], o: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] }, { n: [0, 0, -1], o: [1, 0, 0], u: [-1, 0, 0], v: [0, 1, 0] },
];
const CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]];

/** Is the sun visible from here? Walks through the blocks towards it. */
function sunny(x: number, y: number, z: number) {
  const dx = SUN.x * 0.75, dy = SUN.y * 0.75, dz = SUN.z * 0.75;
  for (let i = 0; i < 64; i++) {
    x += dx; y += dy; z += dz;
    if (y >= H || x < 0 || z < 0 || x >= W || z >= D) return 1;
    const b = BLOCKS[blocks[idx(x | 0, y | 0, z | 0)]];
    if (b.dim || (b.cut && b.shape === "cube" && b.name !== "Glass")) return 0;
  }
  return 1;
}

export class Buf {
  pos: number[] = []; wave: number[] = []; tex: number[] = []; lit: number[] = []; ind: number[] = []; lo = 1e9; hi = 0;
  quad(p: V3[], uv: number[][], layer: number, face: number, wave: number[], l: number[][], flip = false) {
    const b = this.wave.length;
    for (let i = 0; i < 4; i++) { if (p[i][1] < this.lo) this.lo = p[i][1]; if (p[i][1] > this.hi) this.hi = p[i][1]; this.pos.push(p[i][0], p[i][1], p[i][2]); this.wave.push(wave[i]); this.tex.push(uv[i][0], uv[i][1], layer, face); this.lit.push(l[i][0], l[i][1], l[i][2], l[i][3]); }
    if (flip) this.ind.push(b + 1, b + 2, b + 3, b + 1, b + 3, b); else this.ind.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  geometry() {
    if (!this.ind.length) return null;
    const g = new THREE.BufferGeometry(), lo = this.lo / 16, hi = this.hi / 16;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(8, (lo + hi) / 2, 8), Math.hypot(8, 8, (hi - lo) / 2) + 0.5);
    g.setAttribute("position", new THREE.BufferAttribute(new Uint16Array(this.pos), 3));
    g.setAttribute("aWave", new THREE.BufferAttribute(new Uint8Array(this.wave), 1));
    g.setAttribute("aTex", new THREE.BufferAttribute(new Uint8Array(this.tex), 4));
    g.setAttribute("aLight", new THREE.BufferAttribute(new Uint8Array(this.lit), 4, true));
    g.setIndex(this.wave.length > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.ind), 1) : new THREE.BufferAttribute(new Uint16Array(this.ind), 1));
    return g;
  }
}
export const CHUNK = 16;
export type ChunkGeo = { solid: THREE.BufferGeometry | null; cut: THREE.BufferGeometry | null; water: THREE.BufferGeometry | null };

/** One 16×16 column of the world as three meshes: solid, see-through cut-outs, water. Positions are in 1/16 blocks. */
export function buildChunk(cx: number, cz: number): ChunkGeo {
  const solid = new Buf(), cut = new Buf(), water = new Buf();
  const x0 = cx * CHUNK, z0 = cz * CHUNK, S = 16;
  const boxAt = (x: number, y: number, z: number, a: V3, b: V3, layers: number[], out: Buf) => {
    const c = lightAt(x, y, z), above = lightAt(x, y + 1, z), l = [Math.max(c >> 4, above >> 4) * 17, Math.max(c & 15, above & 15) * 17, sunny(x + 0.5, y + 0.6, z + 0.5) * 255, 255];
    FACES.forEach((f, i) => {
      const p = CORNERS.map(([u, v]) => [0, 1, 2].map((k) => { const t = f.o[k] + f.u[k] * u + f.v[k] * v; return [(x - x0) * S, y * S, (z - z0) * S][k] + (t ? b[k] : a[k]); }) as V3);
      const across = i < 2 ? [a[2], b[2]] : [a[0], b[0]], up = i === 2 || i === 3 ? [a[2], b[2]] : [a[1], b[1]];
      out.quad(p, CORNERS.map(([u, v]) => [across[u], up[v]]), layers[i], i, [0, 0, 0, 0], [l, l, l, l]);
    });
  };
  for (let z = z0; z < z0 + CHUNK; z++) for (let x = x0; x < x0 + CHUNK; x++) for (let y = 1; y < H; y++) {
    const id = blocks[idx(x, y, z)];
    if (!id) continue;
    const b = BLOCKS[id], sides = [b.side, b.side, b.top, b.bottom, b.side, b.side];
    if (b.face >= 0 && b.shape === "cube") sides[b.face] = b.front;
    const lx = (x - x0) * S, ly = y * S, lz = (z - z0) * S;
    if (b.shape === "cube" || b.shape === "water") {
      const isWater = b.shape === "water", out = isWater ? water : b.cut ? cut : solid;
      for (let f = 0; f < 6; f++) {
        const F = FACES[f], nx = x + F.n[0], ny = y + F.n[1], nz = z + F.n[2];
        if (!inside(nx, ny, nz)) continue;
        const nid = blocks[idx(nx, ny, nz)], n = BLOCKS[nid];
        if (nid && n.opaque) continue;
        if (nid === id && (isWater || b.name === "Glass")) continue;
        if (isWater && f !== 2) continue;
        if (isWater && nid && n.shape !== "slab" && n.shape !== "post") continue;
        const p: V3[] = [], uv: number[][] = [], ls: number[][] = [], wv: number[] = [];
        const dark = (lightAt(nx, ny, nz) >> 4) < 3;
        for (const [cu, cv] of CORNERS) {
          const v = [0, 1, 2].map((k) => F.o[k] + F.u[k] * cu + F.v[k] * cv);
          p.push([lx + v[0] * S, ly + v[1] * S - (isWater ? 2 : 0), lz + v[2] * S]);
          uv.push([cu * 16, cv * 16]);
          const su = cu ? 1 : -1, sv = cv ? 1 : -1;
          const cells = [[nx, ny, nz], [nx + F.u[0] * su, ny + F.u[1] * su, nz + F.u[2] * su], [nx + F.v[0] * sv, ny + F.v[1] * sv, nz + F.v[2] * sv]];
          const o1 = BLOCKS[get(cells[1][0], cells[1][1], cells[1][2])].opaque, o2 = BLOCKS[get(cells[2][0], cells[2][1], cells[2][2])].opaque;
          cells.push([nx + F.u[0] * su + F.v[0] * sv, ny + F.u[1] * su + F.v[1] * sv, nz + F.u[2] * su + F.v[2] * sv]);
          const o3 = BLOCKS[get(cells[3][0], cells[3][1], cells[3][2])].opaque;
          let s = 0, t = 0, c = 0;
          cells.forEach((q, i) => { if ((i === 1 && o1) || (i === 2 && o2) || (i === 3 && (o3 || (o1 && o2)))) return; const l = lightAt(q[0], q[1], q[2]); s += l >> 4; t += l & 15; c++; });
          const ao = o1 && o2 ? 0 : 3 - (+o1 + +o2 + +o3);
          // nudge towards the middle of the face so the ray starts beside the block, not inside a neighbour
          const mid = [0, 1, 2].map((k) => F.o[k] + F.u[k] * 0.5 + F.v[k] * 0.5), at = v.map((q, k) => q + (mid[k] - q) * 0.12 + F.n[k] * 0.06);
          const lit = dark || f === 1 || f === 3 || f === 5 ? 0 : sunny(x + at[0], y + at[1], z + at[2]);
          ls.push([(s / c) * 17, Math.max((t / c), b.glow * 0.95) * 17, lit * 255, isWater ? (cells.every((q) => BLOCKS[get(q[0], q[1] - 1, q[2])].shape === "water" || q[2] < 0) ? 255 : 0) : [118, 168, 214, 255][ao]]); // water keeps 'open water' here, for the foam at the edge
          wv.push(b.wave);
        }
        out.quad(p, uv, sides[f], f, wv, ls, ls[0][3] + ls[2][3] < ls[1][3] + ls[3][3]);
      }
    } else if (b.shape === "cross" || b.shape === "fire") {
      const c = lightAt(x, y, z), k = sunny(x + 0.5, y + 0.4, z + 0.5) * 255, l = [(c >> 4) * 17, Math.max(c & 15, b.glow) * 17, k, 255], jx = b.shape === "cross" ? ((x * 7 + z * 3) % 5) - 2 : 0, jz = b.shape === "cross" ? ((x * 3 + z * 5) % 5) - 2 : 0;
      const w = b.shape === "fire" ? 2 : b.wave;
      for (const [a, d] of [[[2, 2], [14, 14]], [[14, 2], [2, 14]]]) for (const back of [0, 1]) {
        const [s, e] = back ? [d, a] : [a, d];
        cut.quad([[lx + s[0] + jx, ly, lz + s[1] + jz], [lx + e[0] + jx, ly, lz + e[1] + jz], [lx + e[0] + jx, ly + 16, lz + e[1] + jz], [lx + s[0] + jx, ly + 16, lz + s[1] + jz]], [[0, 0], [16, 0], [16, 16], [0, 16]], b.top, 2, [0, 0, w, w], [l, l, l, l]);
      }
      if (b.shape === "fire") { boxAt(x, y, z, [1, 0, 3], [15, 3, 6], Array(6).fill(b.side), solid); boxAt(x, y, z, [1, 0, 10], [15, 3, 13], Array(6).fill(b.side), solid); boxAt(x, y, z, [3, 3, 1], [6, 5, 15], Array(6).fill(b.side), solid); boxAt(x, y, z, [10, 3, 1], [13, 5, 15], Array(6).fill(b.side), solid); }
    } else if (b.shape === "torch") boxAt(x, y, z, [7, 0, 7], [9, 10, 9], Array(6).fill(b.top), solid);
    else if (b.shape === "slab") boxAt(x, y, z, [0, 0, 0], [16, 8, 16], sides, solid);
    else if (b.shape === "stairs") { boxAt(x, y, z, [0, 0, 0], [16, 8, 16], sides, solid); const d = b.face; boxAt(x, y, z, [d === 0 ? 8 : 0, 8, d === 2 ? 8 : 0], [d === 1 ? 8 : 16, 16, d === 3 ? 8 : 16], sides, solid); }
    else if (b.shape === "door") boxAt(x, y, z, [12, 0, 0], [15, 16, 16], sides, cut);
    else if (b.shape === "lantern") { const hung = BLOCKS[get(x, y + 1, z)].name !== "", o = hung ? 1 : 0, L = Array(6).fill(b.side); boxAt(x, y, z, [5, o, 5], [11, o + 7, 11], L, solid); boxAt(x, y, z, [6, o + 7, 6], [10, o + 9, 10], L, solid); if (hung) boxAt(x, y, z, [7, o + 9, 7], [9, 16, 9], L, solid); }
    else if (b.shape === "carpet") boxAt(x, y, z, [0, 0, 0], [16, 1, 16], sides, solid);
    else if (b.shape === "post") {
      boxAt(x, y, z, [6, 0, 6], [10, 16, 10], sides, solid);
      const joins = (a: number, c: number) => { const n = BLOCKS[get(x + a, y, z + c)]; return n.shape === "post"; };
      if (joins(1, 0)) { boxAt(x, y, z, [10, 12, 7], [16, 15, 9], sides, solid); boxAt(x, y, z, [10, 6, 7], [16, 9, 9], sides, solid); }
      if (joins(-1, 0)) { boxAt(x, y, z, [0, 12, 7], [6, 15, 9], sides, solid); boxAt(x, y, z, [0, 6, 7], [6, 9, 9], sides, solid); }
      if (joins(0, 1)) { boxAt(x, y, z, [7, 12, 10], [9, 15, 16], sides, solid); boxAt(x, y, z, [7, 6, 10], [9, 9, 16], sides, solid); }
      if (joins(0, -1)) { boxAt(x, y, z, [7, 12, 0], [9, 15, 6], sides, solid); boxAt(x, y, z, [7, 6, 0], [9, 9, 6], sides, solid); }
    }
  }
  return { solid: solid.geometry(), cut: cut.geometry(), water: water.geometry() };
}

/** The far shore: snowy mountains in big steps, spruces and open water, beyond the edge of the world (z below 0). Seen, never reached. */
export const FAR = { x: -168, z: -174 };
export function buildFar() {
  const land = new Buf(), water = new Buf(), C = 3, NX = 144, NZ = 58, r = rng(404), hs = new Float32Array(NX * NZ), snow = layer("snow"), stone = layer("stone"), leaf = layer("snowLeaves"), wood = layer("spruceSide");
  const bump = (x: number, z: number, a: number, b: number, h: number, w: number) => h * Math.max(0, 1 - Math.hypot(x - a, (z - b) * 1.3) / w) ** 1.15;
  const wob = (x: number, z: number) => Math.sin(x * 0.21 + z * 0.13) * 2.2 + Math.sin(x * 0.47 - z * 0.31) * 1.6 + Math.sin(x * 0.09 + z * 0.4) * 1.8;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = FAR.x + i * C + 1.5, z = FAR.z + j * C + 1.5, side = Math.abs(x - 48) - (40 - z * 0.55), back = -46 - z + Math.sin(x * 0.11) * 5, e = Math.max(side, back);
    if (e < 0) continue;
    let h = 14 + Math.min(5, e * 0.22) + Math.max(0, wob(x, z)) * Math.min(1, e / 14);
    h += Math.max(bump(x, z, 6, -112, 66, 62), bump(x, z, 104, -108, 54, 54), bump(x, z, -58, -112, 50, 58), bump(x, z, 158, -96, 56, 60), bump(x, z, 135, -30, 30, 40), bump(x, z, -44, -30, 30, 40)) + (e > 16 ? wob(x * 1.7, z * 1.3) * 0.8 : 0);
    hs[j * NX + i] = Math.max(14, Math.round(h * 1) );
  }
  const S = 16, quad = (p: V3[], w: number, h: number, l: number, f: number, k: number, out = land) => { const c = [255, 0, 255, k]; out.quad(p, [[0, 0], [w * S, 0], [w * S, h * S], [0, h * S]], l, f, [0, 0, 0, 0], [c, c, c, c]); };
  const cube = (x: number, y: number, z: number, w: number, h: number, top: number, sideL: number) => { // x, z: corner in blocks from FAR
    const a = x * S, b = (x + w) * S, c = z * S, d = (z + w) * S, y0 = y * S, y1 = (y + h) * S;
    quad([[a, y1, d], [b, y1, d], [b, y1, c], [a, y1, c]], w, w, top, 2, 255);
    quad([[a, y0, d], [b, y0, d], [b, y1, d], [a, y1, d]], w, h, sideL, 4, 235); quad([[b, y0, d], [b, y0, c], [b, y1, c], [b, y1, d]], w, h, sideL, 0, 235); quad([[a, y0, c], [a, y0, d], [a, y1, d], [a, y1, c]], w, h, sideL, 1, 235);
  };
  const at = (i: number, j: number) => (i < 0 || j < 0 || i >= NX || j >= NZ ? 0 : hs[j * NX + i]);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const h = at(i, j); if (!h) continue;
    const a = i * C * S, b = a + C * S, c = j * C * S, d = c + C * S, y = h * S;
    quad([[a, y, d], [b, y, d], [b, y, c], [a, y, c]], C, C, snow, 2, 225 + r() * 30);
    ([[1, 0, 0], [-1, 0, 1], [0, 1, 4]] as const).forEach(([di, dj, f]) => {
      const low = Math.max(9, at(i + di, j + dj)); if (low >= h) return;
      for (let y0 = low; y0 < h; y0 += 6) { const y1 = Math.min(h, y0 + 6), u = y0 * S, v = y1 * S, l = r() < 0.5 + (h - low > 6 ? 0.2 : -0.2) ? stone : snow;
        quad(f === 0 ? [[b, u, d], [b, u, c], [b, v, c], [b, v, d]] : f === 1 ? [[a, u, c], [a, u, d], [a, v, d], [a, v, c]] : [[a, u, d], [b, u, d], [b, v, d], [a, v, d]], C, y1 - y0, l, f, 200 + r() * 55); }
    });
    if (h < 24 && r() < 0.07) { const x = i * C + 0.5, z = j * C + 0.5, t = 5 + r() * 5; cube(x + 1, h, z + 1, 1, 3, wood, wood); for (let k = 0; k < 4; k++) { const w = [5, 4, 2.5, 1][k]; cube(Math.max(0, x + 1.5 - w / 2), h + 2 + k * (t / 4), Math.max(0, z + 1.5 - w / 2), w, t / 4 + 0.4, snow, leaf); } }
  }
  for (let j = 0; j < 15; j++) for (let i = 0; i < 36; i++) { const a = i * 12 * S, b = a + 12 * S, c = -FAR.z * S - (j + 1) * 12 * S, d = c + 12 * S, y = 222; if (c < 0) continue; quad([[a, y, d], [b, y, d], [b, y, c], [a, y, c]], 12, 12, 0, 2, 255, water); }
  return { land: land.geometry()!, water: water.geometry()! };
}
