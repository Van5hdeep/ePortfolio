import * as THREE from "three";
import { BONES, mobFrag, mobVert } from "./shaders";

/**
 * The avatar and the creatures. Every shape and every pixel here is our own drawing, made at start-up: nothing is downloaded.
 * Sizes are in pixels (1/16 of a block) and every model faces +z.
 */
type V3 = [number, number, number];
/** Colour of one pixel of a face. f: 0 +x, 1 -x, 2 top, 3 bottom, 4 front, 5 back; y 0 = top row. "!" before a colour makes it glow. Nothing = the plain colour. */
type Paint = (f: number, x: number, y: number, w: number, h: number) => string | null | undefined;
type Box = [bone: number, x: number, y: number, z: number, w: number, h: number, d: number, colour: string, paint?: Paint, res?: number];
type Wave = "arm" | "leg" | "hop" | "both" | "spider" | "bee" | "wing";
type Kind = { boxes: Box[]; piv: V3[]; legs: number[]; wave: Wave; wide: number };

/** Pixel drawing on the front of a box ("." = plain colour). */
const front = (rows: string[], pal: Record<string, string>, rest?: Paint): Paint => (f, x, y, w, h) => (f === 4 ? pal[rows[y]?.[x] ?? "."] ?? rest?.(f, x, y, w, h) : rest?.(f, x, y, w, h));
const rowsOf = (from: number, to: number, c: string): Paint => (f, _x, y) => (f !== 2 && f !== 3 && y >= from && y < to ? c : undefined);
const foot = (c: string, n = 2): Paint => (f, _x, y, _w, h) => (f === 3 || (f !== 2 && y >= h - n) ? c : undefined);
const cuff = (c: string, n: number): Paint => (f, _x, y, _w, h) => (f === 3 || (f !== 2 && y >= h - n) ? c : undefined);
const spots = (c: string, every: number): Paint => (f, x, y) => ((x * 7 + y * 13 + f * 5 + ((x * y) % 3)) % every === 0 ? c : undefined);

const four = (x: number, z0: number, z1: number, w: number, h: number, c: string, p?: Paint): Box[] => ([[-x, z0], [x - w, z0], [-x, z1], [x - w, z1]] as const).map(([a, b], i) => [4 + i, a, 0, b, w, h, w, c, p]);
const fourPiv = (x: number, z0: number, z1: number, w: number, h: number): V3[] => ([[-x, z0], [x - w, z0], [-x, z1], [x - w, z1]] as const).map(([a, b]) => [a + w / 2, h, b + w / 2]);
/** Two arms, two legs. Bones: 0 body, 1 head, 2 right arm (its own right), 3 left arm, 4 and 5 legs. */
const biped = (o: { head: Box[]; body: Box[]; arm: (x: number, bone: number) => Box[]; leg: (x: number, bone: number) => Box[]; hip: number; shoulder: number; ax: number; lx: number; neck: number; wide?: number; wave?: Wave }): Kind =>
  ({ boxes: [...o.head, ...o.body, ...o.arm(-1, 2), ...o.arm(1, 3), ...o.leg(-1, 4), ...o.leg(1, 5)], piv: [[0, 0, 0], [0, o.neck, 0], [-o.ax, o.shoulder, 0], [o.ax, o.shoulder, 0], [-o.lx, o.hip, 0], [o.lx, o.hip, 0]], legs: [4, 5], wave: o.wave ?? "arm", wide: o.wide ?? 0.8 });
const limb = (x: number, bone: number, y: number, w: number, h: number, d: number, inner: number, c: string, p?: Paint): Box => [bone, x < 0 ? -inner - w : inner, y, -d / 2, w, h, d, c, p];

/* ---------------------------------------------------------------- the avatar */
const BIG: Record<string, string[]> = { V: ["X...X", "X...X", "X...X", "X...X", "X...X", ".X.X.", "..X.."], M: ["X...X", "XX.XX", "X.X.X", "X.X.X", "X...X", "X...X", "X...X"] };
const TINY: Record<string, string> = { V: "X.XX.XX.XX.X.X.", A: ".X.X.XXXXX.XX.X", N: "XX.X.XX.XX.XX.X", S: ".XXX...X...XXX.", H: "X.XX.XXXXX.XX.X", D: "XX.X.XX.XX.XXX.", E: "XXXX..XX.X..XXX", P: "XX.X.XXX.X..X..", M: "X.XXXXXXXX.XX.X", I: "XXX.X..X..X.XXX", R: "XX.X.XXX.X.XX.X" };
/** Text for the shirt: is the pixel at (x, y) inked? */
const ink = (text: string, x: number, y: number, cx: number, y0: number) => { const w = text.length * 4 - 1, a = x - Math.round(cx - w / 2), b = y - y0; if (a < 0 || b < 0 || b > 4 || a >= w || a % 4 === 3) return false; return TINY[text[a >> 2]][b * 3 + (a % 4)] === "X"; };
const vm = (x: number, y: number, cx: number, y0: number, k: number) => { const a = Math.floor((x - Math.round(cx - (11 * k) / 2)) / k), b = Math.floor((y - y0) / k); return a >= 0 && a < 11 && a !== 5 && b >= 0 && b < 7 && BIG[a < 5 ? "V" : "M"][b][a < 5 ? a : a - 6] === "X"; };
const R = 5; // the shirt is drawn five times finer than a normal block, so the letters can be read
const shirt: Paint = (f, x, y, w, h) => {
  if (f === 2) return "#20232f";
  if (f === 4 || f === 5) {
    if (y < 4 && Math.abs(x - w / 2) < 8 - y) return f === 4 ? "#c98d5e" : "#141620"; // neck line
    const top = f === 4 ? 13 : 8;
    if (vm(x, y, w / 2, top, 3)) return "#ffffff";
    if (vm(x - 1, y - 1, w / 2, top, 3)) return "#2f57e0";
    if (ink("VANSHDEEP", x, y, w / 2, top + 26)) return "#9fd0ff";
    if (ink("MISHRA", x, y, w / 2, top + 33)) return "#9fd0ff";
  }
  if (y >= h - 5) return (x >> 1) % 2 ? "#10121a" : "#191c27";
  if (y === h - 7 || y === h - 8) return "#3f63d8";
  return ((x * 3 + y * 7) >> 2) % 9 === 0 ? "#1f2230" : undefined;
};
const sleeve: Paint = (f, x, y, _w, h) => (f === 3 || y > h - 4 ? ((x + y) % 5 === 0 ? "#bd8053" : "#c98d5e") : f !== 2 && (y === h - 5 || y === h - 6) ? "#3f63d8" : f !== 2 && x === (f === 4 ? 2 : 1) && y < h - 6 && f === 0 ? "#2c3a78" : undefined);
const hairy = (rows: string[]): Paint => front(rows, { h: "#2b1a12", H: "#3a2419", s: "#c98d5e", S: "#b97c50", w: "#ffffff", e: "#2a1710", b: "#24150e", m: "#9a5a45", l: "#b56a55" }, (f, x, y) => (f === 2 ? ((x * 5 + y * 3) % 4 ? "#2b1a12" : "#3f281c") : f === 3 ? undefined : y < (f === 5 ? 7 : 4) || (f !== 5 && y < 6 && x === (f === 0 ? 7 : 0)) ? ((x * 3 + y * 5) % 5 ? "#2b1a12" : "#3f281c") : undefined));
const me = biped({
  head: [[1, -4, 24, -4, 8, 8, 8, "#c98d5e", hairy(["hHhhHhhh", "hhHhhhHh", "hsssssHh", "sbbssbbs", "swessews", "ssSSSSss", "slmmmmls", "ssssssss"])],
    // curls standing out from the head
    [1, -4.4, 30, -4.4, 8.8, 2.8, 8.8, "#2b1a12", spots("#442c1f", 5)], [1, -3.4, 32.6, -3.4, 6.6, 1, 6.6, "#2f1d14", spots("#442c1f", 4)], [1, -4.4, 26.5, -4.5, 8.8, 4, 3, "#2b1a12", spots("#442c1f", 5)], [1, -4.5, 28.5, -1.4, 0.9, 2, 4, "#2b1a12"], [1, 3.6, 28.5, -1.4, 0.9, 2, 4, "#2b1a12"], [1, -3.6, 30.4, 4, 2.2, 1.6, 0.7, "#3a2419"], [1, 0.4, 30.8, 4, 2.6, 1.2, 0.7, "#2b1a12"]],
  body: [[0, -4, 12, -2, 8, 12, 4, "#191c27", shirt, R]],
  arm: (x, b) => [limb(x, b, 12, 4, 12, 4, 4, "#191c27", sleeve)],
  leg: (x, b) => [limb(x, b, 0, 4, 12, 4, 0, "#2c3a5e", (f, a, y) => (f === 3 || y > 9 ? (y > 10 ? "#c9ced8" : "#f2f4f8") : f !== 2 && y === 0 ? "#141620" : (a * 5 + y * 3) % 7 === 0 ? "#354672" : undefined))],
  hip: 12, shoulder: 22, ax: 6, lx: 2, neck: 24,
});

/* ---------------------------------------------------------------- people */
const villager = (robe: string, trim: string, hat: Box[], apron?: string): Kind => biped({
  head: [[1, -4, 24, -4, 8, 10, 8, "#c39678", front(["........", "........", "........", "........", "bbbbbbbb", "sweSSews", "sgeSSegs", "........", "........", "...mm..."], { b: "#4a3020", w: "#ffffff", e: "#2a1a12", g: "#3f7f45", S: "#b98a6c", m: "#8a5a48" }, (f) => (f === 2 ? "#bd8f72" : undefined))], [1, -1, 26, 4, 2, 4, 2, "#b0805f"], ...hat],
  body: [[0, -4, 8, -3, 8, 16, 6, robe, (f, x, y, w, h) => (f === 4 && apron && x > 0 && x < 7 && y > 4 && y < 14 ? apron : f === 4 && (x === 3 || x === 4) ? trim : f !== 2 && y > h - 3 ? trim : (x * 3 + y * 5) % 8 === 0 ? trim : undefined)]],
  arm: (x, b) => [limb(x, b, 13, 4, 11, 4, 4, robe, cuff("#c39678", 3))], leg: (x, b) => [limb(x, b, 0, 4, 9, 4, 0, "#5a4636", foot("#33261d", 3))],
  hip: 9, shoulder: 22, ax: 6, lx: 2, neck: 24,
});
const STRAW: Box[] = [[1, -7, 32, -7, 14, 1, 14, "#d9b54a", spots("#c09a35", 4)], [1, -4.3, 33, -4.3, 8.6, 2.4, 8.6, "#e2c25c", rowsOf(1, 2, "#a8492c")]];
const golemSkin: Paint = (f, x, y) => ((x * 3 + y * 5 + f) % 11 === 0 ? "#b8a998" : (x + y * 2) % 17 === 0 ? "#6f8f4a" : (x * 5 + y) % 13 === 0 ? "#efe8de" : undefined);

/* ---------------------------------------------------------------- the list */
const KINDS: Record<string, Kind> = {
  me,
  farmer: villager("#8a6a4c", "#6f5239", STRAW), librarian: villager("#e3ddcf", "#a83c32", [[1, -4.3, 33, -4.3, 8.6, 2.6, 8.6, "#a83c32"], [1, -4.2, 28, 4, 8.4, 0.5, 0.4, "#2a2a30"]]), smith: villager("#5c4a40", "#463830", [], "#2b2723"),
  golem: biped({
    head: [[1, -4, 33, -2, 8, 10, 8, "#ddd2c6", front(["........", "........", "........", "vvvvvvvv", ".rR..Rr.", "........", "........", "........", "..mmmm..", "........"], { v: "#a89a8a", r: "#8a1a14", R: "#d8352c", m: "#9a8c7e" }, golemSkin)], [1, -1, 32, 6, 2, 4, 2, "#c2ae9d"]],
    body: [[0, -9, 21, -5.5, 18, 12, 11, "#ddd2c6", (f, x, y, w, h) => ((f === 4 || f === 0) && (x + ((y * 3) % 5) === 6 || x === 12 - (y >> 2)) ? "#5f8a3f" : golemSkin(f, x, y, w, h))], [0, -4.5, 16, -3, 9, 5, 6, "#cdbfb1", golemSkin]],
    arm: (x, b) => [limb(x, b, 3, 4, 30, 6, 9, "#ddd2c6", golemSkin)], leg: (x, b) => [limb(x, b, 0, 6, 16, 5, 0.5, "#cdbfb1", golemSkin)], hip: 16, shoulder: 31, ax: 11, lx: 3.5, neck: 33, wide: 1.6 }),
  zombie: biped({
    head: [[1, -4, 24, -4, 8, 8, 8, "#5d9150", front(["hhhhhhhh", "hh.hhh.h", "........", "........", ".kk..kk.", "...dd...", "..d..d..", "..dddd.."], { h: "#3f6b38", k: "#12190f", d: "#3f6b38" }, (f, _x, y) => (f === 2 || y < 2 ? "#467a3d" : undefined))]],
    body: [[0, -4, 12, -2, 8, 12, 4, "#2f9c9a", (f, x, y) => (f === 4 && y > 8 && (x + y) % 4 === 0 ? "#5d9150" : (x * 3 + y) % 7 === 0 ? "#278583" : undefined)]],
    arm: (x, b) => [limb(x, b, 12, 4, 12, 4, 4, "#5d9150", (f, a, y) => (y < 4 && f !== 3 ? "#2f9c9a" : (a + y * 3) % 7 === 0 ? "#528347" : undefined))], leg: (x, b) => [limb(x, b, 0, 4, 12, 4, 0, "#41469a", foot("#4b4b52", 2))], hip: 12, shoulder: 22, ax: 6, lx: 2, neck: 24 }),
  skeleton: biped({
    head: [[1, -4, 24, -4, 8, 8, 8, "#c9c9c9", front(["........", "........", "........", "........", ".kkggkk.", "...kk...", "........", "kgkgkgkg"], { k: "#1c1c1f", g: "#8f8f92" }, spots("#b5b5b5", 9))]],
    body: [[0, -4, 12, -2, 8, 12, 4, "#bdbdbd", (f, x, y) => (f === 2 || f === 3 ? undefined : x === 3 || x === 4 ? (y % 2 ? "#dcdcdc" : "#8f8f92") : y % 3 === 1 && y < 9 ? "#d6d6d6" : null)]],
    arm: (x, b) => [limb(x, b, 12, 2, 12, 2, 4, "#cfcfcf", spots("#a9a9ac", 5)), ...(b === 3 ? ([[3, 4.5, 6, 4, 1, 12, 1, "#7a552e"], [3, 4.5, 5, 2, 1, 1, 2, "#7a552e"], [3, 4.5, 18, 2, 1, 1, 2, "#7a552e"], [3, 4.9, 6, 1.6, 0.25, 12, 0.25, "#e8e8e8"]] as Box[]) : [])],
    leg: (x, b) => [limb(x, b, 0, 2, 12, 2, 1, "#c4c4c4", spots("#a0a0a4", 5))], hip: 12, shoulder: 23, ax: 5, lx: 2, neck: 24 }),
  enderman: biped({
    head: [[1, -4, 42, -4, 8, 8, 8, "#17131c", front(["........", "........", "........", "........", "pPp..pPp", "........", "........", "........"], { p: "!#c45cf0", P: "!#f3b6ff" }, spots("#221b2a", 6))]],
    body: [[0, -4, 30, -2, 8, 12, 4, "#17131c", spots("#241d2c", 7)]], arm: (x, b) => [limb(x, b, 12, 2, 30, 2, 4, "#17131c", spots("#241d2c", 9))], leg: (x, b) => [limb(x, b, 0, 2, 30, 2, 1, "#17131c", spots("#241d2c", 9))], hip: 30, shoulder: 41, ax: 5, lx: 2, neck: 42 }),
  witch: biped({
    head: [[1, -4, 24, -4, 8, 10, 8, "#c39678", front(["hhhhhhhh", "hh....hh", "h......h", "h......h", "h......h", "h.pwwp.h", "h......h", "........", "........", "..mmmm.."], { h: "#2a1b34", p: "#7a2ea0", w: "#ffffff", m: "#6e4538" }, (f, _x, y) => (f === 5 || (f < 2 && y < 7) ? "#2a1b34" : undefined))], [1, -1, 26, 4, 2, 4, 2, "#b0805f"], [1, 0.4, 26, 6, 1, 1, 0.7, "#5b8a3a"],
      [1, -6, 32.4, -6, 12, 1.2, 12, "#2d2338"], [1, -3.6, 33.6, -3.6, 7.2, 4, 7.2, "#33283f", rowsOf(2, 4, "#5b8a3a")], [1, -2.4, 37.6, -3, 4.8, 4, 4.8, "#2d2338"], [1, -1.2, 41.6, -3.4, 2.4, 3, 2.4, "#2d2338"]],
    body: [[0, -4, 6, -3, 8, 18, 6, "#4a2f63", (f, x, y, _w, h) => (f === 4 && (x === 3 || x === 4) ? "#6c4690" : f !== 2 && y > h - 3 ? "#3b7a4c" : (x * 3 + y * 5) % 8 === 0 ? "#3c2551" : undefined)]],
    arm: (x, b) => [limb(x, b, 13, 4, 11, 4, 4, "#4a2f63", cuff("#c39678", 3))], leg: (x, b) => [limb(x, b, 0, 4, 8, 4, 0, "#2d2338")], hip: 8, shoulder: 22, ax: 6, lx: 2, neck: 24 }),
  warden: biped({
    head: [[1, -8, 34, -5, 16, 16, 10, "#0f3038", front([".....tttttt.....", "................", "................", "................", "................", "................", "..t..........t..", "................", "................", "...kkkkkkkkkk...", "..kbkbkbkbkbkk..", "..kkkkkkkkkkkk..", "..kkbkbkbkbkkk..", "...kkkkkkkkkk...", "................", "................"], { t: "!#39c8d4", k: "#05161a", b: "#b9c9b4" }, spots("#184550", 9))],
      [1, -18, 42, -1, 10, 11, 1, "#1b5a63", (f, x, y) => (f > 3 ? (x < 3 && y < 8 && (y >> 1) % 2 ? null : (x + y) % 5 === 0 ? "!#39c8d4" : undefined) : undefined)], [1, 8, 42, -1, 10, 11, 1, "#1b5a63", (f, x, y) => (f > 3 ? (x > 6 && y < 8 && (y >> 1) % 2 ? null : (x + y) % 5 === 0 ? "!#39c8d4" : undefined) : undefined)]],
    body: [[0, -9, 13, -5.5, 18, 21, 11, "#0d2a31", (f, x, y, w) => { if (f !== 4) return (x * 7 + y * 3) % 13 === 0 ? "#174049" : undefined; const c = Math.abs(x - (w - 1) / 2); return y > 5 && y < 17 && c < 6 ? ((y - 6) % 3 === 0 && c > 1.6 ? "#c5d2bb" : c < 2 && y > 8 && y < 14 ? "!#4fe3ee" : "#071a1f") : (x * 5 + y) % 11 === 0 ? "#174049" : undefined; }]],
    arm: (x, b) => [limb(x, b, 6, 8, 28, 8, 9, "#0f3038", (f, a, y) => (y > 24 ? "#c5d2bb" : (a * 3 + y * 5) % 17 === 0 ? "!#2ba6b2" : (a + y) % 7 === 0 ? "#184550" : undefined))], leg: (x, b) => [limb(x, b, 0, 6, 13, 6, 1.5, "#0d2a31", foot("#174049", 3))], hip: 13, shoulder: 32, ax: 13, lx: 4.5, neck: 34, wide: 1.8 }),
  creeper: { boxes: [[1, -4, 18, -4, 8, 8, 8, "#4fae46", front(["........", "........", ".kk..kk.", ".kk..kk.", "...kk...", "..kkkk..", "..kkkk..", "..k..k.."], { k: "#0e140d" }, spots("#7fd074", 5))], [0, -4, 6, -2, 8, 12, 4, "#49a441", spots("#78c96d", 5)], ...([[-4, -6], [0, -6], [-4, 2], [0, 2]] as const).map(([x, z], i): Box => [4 + i, x, 0, z, 4, 6, 4, "#3f9438", foot("#1f2b1c", 1)])], piv: [[0, 6, 0], [0, 18, 0], [0, 0, 0], [0, 0, 0], [-2, 6, -4], [2, 6, -4], [-2, 6, 4], [2, 6, 4]], legs: [4, 5, 6, 7], wave: "hop", wide: 0.8 },
  spider: { boxes: [[1, -4, 5, 3, 8, 8, 8, "#3a322e", front(["........", "........", ".r....r.", ".rr..rr.", "r.r..r.r", "........", "..w..w..", "..w..w.."], { r: "!#e0352a", w: "#d8d0c4" }, spots("#4a403b", 5))], [0, -3, 6, -3, 6, 6, 6, "#332b28"], [0, -5, 6, -15, 10, 8, 12, "#3a322e", spots("#544842", 6)], ...[0, 1, 2, 3].flatMap((i): Box[] => [[4 + i, -19, 8, 1.5 - i * 1.8, 16, 2, 2, "#332b28", spots("#574a43", 4)], [8 + i, 3, 8, 1.5 - i * 1.8, 16, 2, 2, "#332b28", spots("#574a43", 4)]])],
    piv: [[0, 0, 0], [0, 9, 3], [0, 0, 0], [0, 0, 0], ...[0, 1, 2, 3].map((i): V3 => [-3, 9, 2.5 - i * 1.8]), ...[0, 1, 2, 3].map((i): V3 => [3, 9, 2.5 - i * 1.8])], legs: [4, 5, 6, 7, 8, 9, 10, 11], wave: "spider", wide: 1.7 },
  slime: { boxes: [[0, -7, 0, -7, 14, 13, 14, "#79c566", (f, x, y, w, h) => { const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1; if (f === 4) { if (y > 3 && y < 7 && ((x > 1 && x < 5) || (x > 8 && x < 12))) return "#26431f"; if (y > 8 && y < 11 && x === 8) return "#26431f"; } return edge ? "#a3e08f" : x > 2 && y > 2 && x < w - 3 && y < h - 3 ? "#5fae4d" : undefined; }]], piv: [[0, 0, 0]], legs: [], wave: "hop", wide: 1.1 },
  pig: { boxes: [[0, -5, 6, -8, 10, 8, 16, "#eda5a5", spots("#e39797", 6)], [1, -4, 8, 7, 8, 8, 8, "#f0adad", front(["........", "........", "........", "kw....wk", "........", "........", "........", "........"], { k: "#1c1010", w: "#ffffff" }, spots("#e6a0a0", 7))], [1, -2, 9, 15, 4, 3, 1, "#e08e8e", front(["....", "k..k", "...."], { k: "#7a3c3c" })], ...four(5, -7, 3, 4, 6, "#e69c9c", foot("#a06060"))], piv: [[0, 0, 0], [0, 12, 8], [0, 0, 0], [0, 0, 0], ...fourPiv(5, -7, 3, 4, 6)], legs: [4, 5, 6, 7], wave: "leg", wide: 1 },
  cow: { boxes: [[0, -6, 11, -9, 12, 10, 18, "#4a372b", (f, x, y) => (f === 3 ? "#d9a9a0" : Math.sin(x * 0.75 + f * 1.7) + Math.cos(y * 0.9 + f) > 0.75 ? "#efece6" : (x * 7 + y * 3) % 9 === 0 ? "#3f2e23" : undefined)], [0, -2, 9.6, -7, 4, 1.4, 5, "#e3aaa2"], [1, -4, 16, 8, 8, 8, 6, "#4a372b", front(["...ww...", "...ww...", "...ww...", "kw.ww.wk", "...ww...", ".pppppp.", ".pkppkp.", ".pppppp."], { w: "#efece6", k: "#120c0a", p: "#d8b5a6" }, spots("#3f2e23", 7))], [1, -5, 22, 10, 1, 3, 1, "#d9d2c3"], [1, 4, 22, 10, 1, 3, 1, "#d9d2c3"], [2, -0.5, 10, -10, 1, 10, 1, "#3f2e23", foot("#efece6", 3)], ...four(6, -8, 5, 4, 11, "#4a372b", foot("#8d8478", 2))], piv: [[0, 0, 0], [0, 20, 8], [0, 20, -9], [0, 0, 0], ...fourPiv(6, -8, 5, 4, 11)], legs: [4, 5, 6, 7], wave: "leg", wide: 1.2 },
  sheep: { boxes: [[0, -6, 9, -9, 12, 10, 18, "#ecebe6", spots("#dcdad3", 4)], [1, -3, 14, 8, 6, 6, 7, "#b89f8b", front(["......", "......", "kw..wk", "......", "..pp..", "......"], { k: "#1c1512", w: "#ffffff", p: "#d9a0a0" })], [1, -3.6, 17, 7.4, 7.2, 4, 6, "#f4f2ec", spots("#e2dfd7", 4)], ...four(5, -7, 4, 4, 10, "#ecebe6", foot("#a9927f", 5))], piv: [[0, 0, 0], [0, 17, 8], [0, 0, 0], [0, 0, 0], ...fourPiv(5, -7, 4, 4, 10)], legs: [4, 5, 6, 7], wave: "leg", wide: 1.1 },
  hen: { boxes: [[0, -3, 5, -4, 6, 6, 8, "#f5f3ef", spots("#e4e1da", 5)], [2, -4, 6, -3, 1, 4, 6, "#e6e3dc", spots("#d2cec5", 4)], [3, 3, 6, -3, 1, 4, 6, "#e6e3dc", spots("#d2cec5", 4)], [1, -2, 9, 3, 4, 6, 3, "#ffffff", front(["....", "k..k", "....", "....", "....", "...."], { k: "#17120f" })], [1, -2, 11, 6, 4, 2, 2, "#eba43a"], [1, -1, 9, 5.6, 2, 2, 1.4, "#c8362c"], [1, -0.7, 15, 3.6, 1.4, 1.2, 2, "#c8362c"], [4, -2.4, 0, 0, 1, 5, 1, "#e0952c"], [4, -3, 0, 0, 2.4, 0.5, 2.6, "#e0952c"], [5, 1.4, 0, 0, 1, 5, 1, "#e0952c"], [5, 0.8, 0, 0, 2.4, 0.5, 2.6, "#e0952c"]], piv: [[0, 0, 0], [0, 10, 3], [-3, 10, 0], [3, 10, 0], [-2, 5, 0.5], [2, 5, 0.5]], legs: [4, 5], wave: "wing", wide: 0.5 },
  fox: { boxes: [[0, -3, 5, -6, 6, 6, 11, "#dd7a2c", (f) => (f === 3 ? "#f6efe6" : undefined)], [2, -2.5, 6, -15, 5, 5, 9, "#dd7a2c", (f, x) => (f === 5 || (f === 0 && x > 6) || (f === 1 && x < 2) ? "#f6efe6" : undefined)], [1, -4, 7, 4, 8, 6, 6, "#e38538", front(["........", "........", "wk....kw", "ww....ww", "www..www", "wwwwwwww"], { k: "#17120f", w: "#f6efe6" })], [1, -2, 7, 10, 4, 2, 3, "#f6efe6", front(["kk..", "...."].map((r) => (r[0] === "k" ? ".kk." : r)), { k: "#1c1512" })], [1, -4, 13, 5, 2, 2, 1, "#3a2417"], [1, 2, 13, 5, 2, 2, 1, "#3a2417"], ...four(3, -5, 2, 2, 5, "#3a2417")], piv: [[0, 0, 0], [0, 9, 5], [0, 9, -6], [0, 0, 0], ...fourPiv(3, -5, 2, 2, 5)], legs: [4, 5, 6, 7], wave: "leg", wide: 0.7 },
  wolf: { boxes: [[0, -3, 7, -7, 6, 6, 9, "#d3cfcb", spots("#bfbab5", 5)], [0, -4, 6.5, 1, 8, 7, 6, "#dedad6", spots("#c9c4bf", 4)], [2, -1, 8, -14, 2, 2, 8, "#c9c4bf"], [1, -3, 8, 6, 6, 6, 4, "#d8d4d0", front(["......", "......", "k....k", "w....w", "......", "......"], { k: "#1a1512", w: "#ffffff" })], [1, -1.5, 8, 10, 3, 3, 4, "#cbb9a4", front(["kkk", "...", "..."], { k: "#1a1512" })], [1, -3, 14, 7, 2, 2, 1, "#a9a39d"], [1, 1, 14, 7, 2, 2, 1, "#a9a39d"], [0, -3.2, 9, 5.8, 6.4, 1.4, 0.8, "#c8362c"], ...four(3, -6, 4, 2, 8, "#d3cfcb")], piv: [[0, 0, 0], [0, 11, 7], [0, 10, -6], [0, 0, 0], ...fourPiv(3, -6, 4, 2, 8)], legs: [4, 5, 6, 7], wave: "leg", wide: 0.8 },
  cat: { boxes: [[0, -2, 5, -8, 4, 5, 15, "#d98f45", (f, x, y) => (f !== 3 && (f === 2 ? y : x) % 4 === 1 ? "#b96f2c" : undefined)], [1, -2.5, 8, 6, 5, 4, 5, "#e09a50", front([".b.b.", "g...g", "..p..", "wwwww"], { b: "#b96f2c", g: "#5fae4d", p: "#d98585", w: "#f3e6d4" })], [1, -2, 12, 8, 1, 1, 2, "#b96f2c"], [1, 1, 12, 8, 1, 1, 2, "#b96f2c"], [2, -0.5, 9, -16, 1, 1, 9, "#b96f2c"], ...four(2, -7, 4, 2, 6, "#d98f45", foot("#f3e6d4", 2))], piv: [[0, 0, 0], [0, 10, 6], [0, 9.5, -8], [0, 0, 0], ...fourPiv(2, -7, 4, 2, 6)], legs: [4, 5, 6, 7], wave: "leg", wide: 0.6 },
  horse: { boxes: [[0, -5, 11, -11, 10, 10, 22, "#8a5a34", spots("#7c4f2d", 6)], [1, -2, 18, 7, 4, 13, 7, "#8a5a34"], [1, -3, 28, 8, 6, 5, 7, "#8f5f38", front(["..ww..", "..ww..", "..ww..", "..ww..", "......"], { w: "#efe6da" }, (f, x, y) => (y === 1 && ((f === 0 && x === 3) || (f === 1 && x === 3)) ? "#120c08" : undefined))], [1, -2, 28, 15, 4, 4, 5, "#7a4d2b", front(["....", "k..k", "....", "...."], { k: "#2a1a10" })], [1, -1, 20, 5.4, 2, 14, 2, "#2c1c12"], [1, -3, 33, 8, 2, 3, 1, "#7a4d2b"], [1, 1, 33, 8, 2, 3, 1, "#7a4d2b"], [2, -1.5, 8, -14, 3, 13, 3, "#2c1c12"], ...four(5, -11, 7, 4, 11, "#7c4f2d", foot("#2c1c12", 3))], piv: [[0, 0, 0], [0, 20, 9], [0, 20, -11], [0, 0, 0], ...fourPiv(5, -11, 7, 4, 11)], legs: [4, 5, 6, 7], wave: "leg", wide: 1.4 },
  bee: { boxes: [[0, -3.5, 0, -5, 7, 7, 10, "#e8b53a", (f, x, y) => { if (f === 4) return y > 1 && y < 4 && (x < 2 || x > 4) ? "#1d1612" : undefined; const s = f === 2 || f === 3 ? y : f === 0 ? x : 9 - x; return f === 5 ? "#3a2417" : s > 3 && s % 4 < 2 ? "#3a2417" : undefined; }], [0, -2, 6, 5, 1, 2, 2, "#1d1612"], [0, 1, 6, 5, 1, 2, 2, "#1d1612"], [2, -10, 7, -3, 8, 0.3, 6, "#e6f3fa"], [3, 2, 7, -3, 8, 0.3, 6, "#e6f3fa"]], piv: [[0, 3, 0], [0, 0, 0], [-2, 7, 0], [2, 7, 0]], legs: [], wave: "bee", wide: 0.6 },
};

/* ---------------------------------------------------------------- building */
const AW = 512, AH = 512;
const lin = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export class Zoo {
  private data = new Uint8Array(AW * AH * 4); private sx = 0; private sy = 0; private row = 0; private geos = new Map<string, THREE.BufferGeometry>();
  readonly skin = new THREE.DataTexture(this.data, AW, AH);
  constructor(private uniforms: Record<string, THREE.IUniform>) { this.skin.magFilter = this.skin.minFilter = THREE.NearestFilter; }
  /** Room for a face on the shared picture, painted pixel by pixel. */
  private face(w: number, h: number, f: number, c: string, paint: Paint | undefined, seed: number): [number, number] {
    if (this.sx + w > AW) { this.sx = 0; this.sy += this.row; this.row = 0; }
    const x0 = this.sx, y0 = this.sy; this.sx += w; this.row = Math.max(this.row, h);
    if (y0 + h > AH) throw new Error("creature picture is full");
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = ((y0 + h - 1 - y) * AW + x0 + x) * 4, p = paint?.(f, x, y, w, h), glow = p?.[0] === "!";
      if (p === null) { this.data[o + 3] = 0; continue; }
      const v = lin(glow ? p!.slice(1) : p ?? c), n = Math.sin((x * 12.9 + y * 78.2 + seed * 37.7) * 1.7) * 43758.5, k = glow ? 1 : 0.94 + (n - Math.floor(n)) * 0.12;
      for (let i = 0; i < 3; i++) this.data[o + i] = Math.min(255, v[i] * k); this.data[o + 3] = glow ? 150 : 255;
    }
    return [x0, y0];
  }
  private geometry(kind: string) {
    const old = this.geos.get(kind); if (old) return old;
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], bone: number[] = [];
    KINDS[kind].boxes.forEach(([b, x, y, z, w, h, d, c, paint, res = 1], n) => {
      const X = x + w, Y = y + h, Z = z + d;
      // corners: bottom left, bottom right, top right, top left, seen from outside
      const faces: [V3[], V3, number, number][] = [
        [[[X, y, Z], [X, y, z], [X, Y, z], [X, Y, Z]], [1, 0, 0], d, h], [[[x, y, z], [x, y, Z], [x, Y, Z], [x, Y, z]], [-1, 0, 0], d, h],
        [[[x, Y, Z], [X, Y, Z], [X, Y, z], [x, Y, z]], [0, 1, 0], w, d], [[[x, y, z], [X, y, z], [X, y, Z], [x, y, Z]], [0, -1, 0], w, d],
        [[[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], [0, 0, 1], w, h], [[[X, y, z], [x, y, z], [x, Y, z], [X, Y, z]], [0, 0, -1], w, h],
      ];
      faces.forEach(([p, no, fw, fh], f) => {
        const pw = Math.max(1, Math.round(fw * res)), ph = Math.max(1, Math.round(fh * res)), [ax, ay] = this.face(pw, ph, f, c, paint, n * 7 + f), e = 0.02;
        const u0 = (ax + e) / AW, u1 = (ax + pw - e) / AW, v0 = (ay + e) / AH, v1 = (ay + ph - e) / AH, t = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
        for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(p[i][0] / 16, p[i][1] / 16, p[i][2] / 16); nor.push(...no); uv.push(...t[i]); bone.push(b); }
      });
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("aBone", new THREE.Float32BufferAttribute(bone, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.4, 0), 2.6);
    this.skin.needsUpdate = true; this.geos.set(kind, g); return g;
  }
  make(kind: string, x: number, z: number, turn: number, o: { y?: number; roam?: number; wave?: boolean; scale?: number } = {}): Mob {
    const k = KINDS[kind], rot = Array.from({ length: BONES }, () => new THREE.Vector3()), piv = Array.from({ length: BONES }, (_, i) => new THREE.Vector3(...(k.piv[i] ?? [0, 0, 0])).divideScalar(16));
    const mat = new THREE.ShaderMaterial({ uniforms: { ...this.uniforms, uLit: { value: new THREE.Vector4(1, 0, 0.7, 1) }, uSkin: { value: this.skin }, uRot: { value: rot }, uPiv: { value: piv } }, vertexShader: mobVert, fragmentShader: mobFrag, side: kind === "skeleton" || kind === "warden" ? THREE.DoubleSide : THREE.FrontSide });
    const mesh = new THREE.Mesh(this.geometry(kind), mat), y = o.y ?? 14;
    mesh.position.set(x, y, z); mesh.rotation.y = turn; mesh.scale.setScalar(o.scale ?? 1);
    return { kind, mesh, mat, rot, k, home: [x, z], y, turn, roam: o.roam ?? 0, wave: !!o.wave, to: null, wait: 1 + ((x * 7 + z) % 5), phase: 0, go: 0, own: (x * 1.93 + z * 0.77) % 6.28, scale: o.scale ?? 1 };
  }
}
export type Mob = { kind: string; mesh: THREE.Mesh; mat: THREE.ShaderMaterial; rot: THREE.Vector3[]; k: Kind; home: [number, number]; y: number; turn: number; roam: number; wave: boolean; to: [number, number] | null; wait: number; phase: number; go: number; /** head start, so no two move in step */ own: number; scale: number };

/** Sets the pose: go = walking (0 to 1), hi = waving (0 to 1). */
export function pose(m: Mob, t: number, go: number, hi: number) {
  const { rot, k, mesh } = m, a = m.own, T = t + a, me = m.kind === "me", beat = Math.sin(T * (me ? 5.4 : 4.2 + (a % 1.6)));
  k.legs.forEach((b, i) => { const side = k.wave === "spider" ? i % 4 : i; rot[b].set(k.wave === "spider" ? 0 : Math.sin(m.phase + (side === 0 || side === 3 ? 0 : Math.PI)) * 0.55 * go, 0, 0); });
  rot[1].set(Math.sin(T * 0.9) * 0.06, Math.sin(T * 0.6) * 0.32 * (1 - go) * (1 - hi * 0.7), 0);
  mesh.position.y = m.y; mesh.scale.setScalar(m.scale);
  const down = m.kind === "zombie" ? -1.35 : 0;
  if (k.wave === "arm") { // the right arm goes up and waves; the left one hangs
    const up = m.kind === "golem" || m.kind === "warden" ? 2.5 : 2.72;
    rot[2].set(down * (1 - hi) + Math.sin(m.phase) * 0.5 * go, 0, (-up + beat * 0.34) * hi - 0.03 - Math.sin(T * 1.1) * 0.03); rot[3].set(down * (1 - hi) - Math.sin(m.phase) * 0.5 * go, 0, 0.05 + Math.sin(T * 1.1) * 0.03);
    rot[1].z = hi * 0.09 * Math.sin(T * 2.1);
  } else if (k.wave === "leg") { rot[6].x -= hi * (1.15 + beat * 0.35); rot[1].z = hi * 0.16 * Math.sin(T * 2.4); rot[2].y = Math.sin(T * (2 + hi * 7)) * (0.2 + hi * 0.25); }
  else if (k.wave === "wing") { rot[2].z = -hi * (0.9 + beat * 0.8); rot[3].z = hi * (0.9 + beat * 0.8); mesh.position.y += hi * Math.max(0, beat) * 0.18; }
  else if (k.wave === "bee") { rot[2].z = Math.sin(t * 60) * 0.5; rot[3].z = -Math.sin(t * 60) * 0.5; mesh.position.y += Math.sin(T * 2) * 0.25; mesh.rotation.z = hi * Math.sin(T * 3) * 0.35; }
  else if (k.wave === "spider") { for (let i = 0; i < 4; i++) { const w = Math.sin(m.phase * 1.4 + i * 1.6) * 0.3 * go; rot[4 + i].set(0, 0.5 - i * 0.33 + w, 0.42); rot[8 + i].set(0, -0.5 + i * 0.33 + w, -0.42); } rot[4].z -= hi * (1.25 + beat * 0.3); rot[8].z += hi * (1.25 - beat * 0.3); }
  else { const j = Math.max(0, Math.sin(T * 3.4)); mesh.position.y += hi * j * 0.42; const q = 1 + (hi * (j > 0 ? 0.1 : -0.12) + (m.kind === "slime" ? 0.05 : 0)) * Math.sin(T * 3.4); mesh.scale.set(m.scale * (2 - q), m.scale * q, m.scale * (2 - q)); if (m.kind === "creeper") { rot[1].z = hi * 0.28 * Math.sin(T * 3.4 * 0.5); rot[6].x -= hi * j * 0.9; } }
}
/** Where everyone stands at the end: the avatar in front, small ones near, tall ones to the sides. */
export const CROWD: [kind: string, x: number, z: number, turn: number, y?: number][] = [
  ["hen", 46.8, 16.8, 0.3], ["cat", 50.3, 16.9, -0.2], ["wolf", 45.3, 15.8, 0.35], ["fox", 51.8, 15.9, -0.3], ["creeper", 46.5, 14.7, 0.1], ["skeleton", 50.5, 14.6, -0.1], ["pig", 43.7, 15.4, 0.5], ["sheep", 53.7, 15.2, -0.45],
  ["farmer", 44.6, 13.9, 0.2], ["smith", 52.4, 13.7, -0.2], ["librarian", 54.6, 13.6, -0.35], ["cow", 49.4, 15.1, -0.1], ["zombie", 43.3, 13, 0.3], ["witch", 56.4, 14, -0.4], ["slime", 41.9, 15.9, 0.5], ["spider", 56, 16.4, -0.6], ["enderman", 42.1, 12.5, 0.35], ["golem", 58.6, 13.8, -0.45], ["warden", 40.2, 13.4, 0.45], ["horse", 60.4, 16, -0.7], ["bee", 45.8, 14.8, 0.2, 16.4], ["bee", 52.9, 14.6, -0.3, 16.8],
];
