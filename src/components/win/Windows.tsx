"use client";
/* eslint-disable @next/next/no-img-element */
import { Component, createRef, useEffect, useRef } from "react";
import { Open_Sans } from "next/font/google";
import { site } from "@/content/site";
import { VERSIONS, markReady, setMode } from "@/lib/mode";
import { setVolume, useMusic } from "@/lib/music";
import VersionIcon from "../VersionIcon";
import AppBody, { type Shell } from "./apps";
import { APPS, HASH_APP, LAYOUTS, PINNED, certs, projects, type AppId, type Zone } from "./data";
import Lock from "./Lock";
import Widgets, { WeatherIcon, weatherText, type Weather } from "./Widgets";
import "./win.css";

// Segoe UI exists only on Windows; this stands in for it on Mac and phones.
const fallback = Open_Sans({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-win", preload: false });

const BAR = 48, CELL = { w: 96, h: 94, x: 8, y: 10 };
const UNLOCKED = "vm-win-unlocked", PREFS = "vm-win";
type Win = { id: AppId; x: number; y: number; w: number; h: number; z: number; min: boolean; max: boolean; tile: Zone | null; closing: boolean };
type Menu = "" | "start" | "ver" | "quick" | "cal" | "task";
type Item = [string, () => void];
type IconId = AppId | "versions";
type Cell = { c: number; r: number };
type State = {
  phase: "lock" | "desk"; vw: number; vh: number; now: Date; dark: boolean; warm: boolean; motion: boolean; bright: number;
  wins: Win[]; top: number; menu: Menu; q: string; ctx: { x: number; y: number; items: Item[] } | null;
  ghost: Zone | null; snap: AppId | ""; assist: { zones: Zone[]; used: AppId[] } | null; preview: AppId | "";
  sel: IconId[]; pos: Partial<Record<IconId, Cell>>; proj: string; cert: number; toast: string; weather: Weather | null; noWeather: boolean;
};
type Drag = { id: AppId; dir: string; sx: number; sy: number; w: Win; live: boolean; g: Zone | null; rect: { x: number; y: number; w: number; h: number }; turn: number; dirx: number; turns: number; t: number };

const ICONS: IconId[] = [...PINNED, "versions"];
const iconOf = (id: IconId) => (id === "versions" ? { name: "Switch version", icon: "/win/i-versions.svg" } : APPS[id]);
const winEl = (id: AppId) => document.getElementById(`win-${id}`);

/** A live miniature of a window (a scaled copy of it), for taskbar previews, task view and snap suggestions. */
function Thumb({ id, w, h }: { id: AppId; w: number; h: number }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const src = winEl(id), box = host.current;
    if (!src || !box) return;
    const c = src.cloneNode(true) as HTMLElement, sw = src.offsetWidth, sh = src.offsetHeight, k = Math.min(w / sw, h / sh);
    c.removeAttribute("id");
    c.className = "win";
    Object.assign(c.style, { left: `${(w - sw * k) / 2}px`, top: `${(h - sh * k) / 2}px`, width: `${sw}px`, height: `${sh}px`, transform: `scale(${k})`, transformOrigin: "0 0", animation: "none", zIndex: "0" });
    box.replaceChildren(c);
  }, [id, w, h]);
  return <div ref={host} className="thumb" aria-hidden="true" inert style={{ width: w, height: h }} />;
}

function VolumeRow() {
  const m = useMusic();
  return (
    <label className="slide">
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M2 7h3l4-3.500v11L5 11H2zM12 6.500a4 4 0 0 1 0 5M14 4a7 7 0 0 1 0 10" /></svg>
      <input type="range" min="0" max="100" value={Math.round(m.volume * 100)} onChange={(e) => setVolume(+e.target.value / 100)} aria-label="Music volume" />
    </label>
  );
}

export default class Windows extends Component<object, State> {
  root = createRef<HTMLDivElement>();
  wall = createRef<HTMLImageElement>();
  text = createRef<HTMLDivElement>();
  search = createRef<HTMLInputElement>();
  marquee = createRef<HTMLDivElement>();
  drag: Drag | null = null;
  icoDrag: { sx: number; sy: number; live: boolean; ids: IconId[]; dx: number; dy: number } | null = null;
  box: { x: number; y: number } | null = null;
  timers: Record<string, ReturnType<typeof setTimeout>> = {};
  ro?: ResizeObserver;
  dragged = false;
  hinted = false;

  constructor(props: object) {
    super(props);
    let prefs: { dark?: boolean; pos?: State["pos"] } = {}, open = false;
    try { prefs = JSON.parse(localStorage.getItem(PREFS) ?? "{}"); open = sessionStorage.getItem(UNLOCKED) === "1"; } catch {}
    this.state = {
      phase: open ? "desk" : "lock", vw: window.innerWidth, vh: window.innerHeight, now: new Date(), dark: !!prefs.dark, warm: false, motion: true, bright: 100,
      wins: [], top: 10, menu: "", q: "", ctx: null, ghost: null, snap: "", assist: null, preview: "", sel: [], pos: prefs.pos ?? {}, proj: "", cert: 0, toast: "", weather: null, noWeather: false,
    };
  }

  componentDidMount() {
    this.ro = new ResizeObserver(() => {
      const r = this.root.current;
      if (!r) return;
      const vw = r.offsetWidth, vh = r.offsetHeight;
      if (vw && (vw !== this.state.vw || vh !== this.state.vh)) this.setState((s) => ({ vw, vh, wins: s.wins.map((w) => ({ ...w, ...this.keep(w, vw, vh) })) }));
    });
    this.ro.observe(this.root.current!);
    this.timers.clock = setInterval(() => { const n = new Date(); if (n.getMinutes() !== this.state.now.getMinutes()) this.setState({ now: n }); }, 1000);
    this.timers.weather = setInterval(this.loadWeather, 15 * 60e3);
    void this.loadWeather();
    window.addEventListener("keydown", this.keys);
    const img = this.wall.current!;
    if (img.complete) markReady(); else { img.addEventListener("load", markReady, { once: true }); img.addEventListener("error", markReady, { once: true }); }
    if (this.state.phase === "desk") this.fromHash();
  }
  componentWillUnmount() {
    this.ro?.disconnect();
    Object.values(this.timers).forEach((t) => clearInterval(t));
    window.removeEventListener("keydown", this.keys);
  }
  componentDidUpdate(_: object, before: State) {
    if (before.dark !== this.state.dark || before.pos !== this.state.pos) try { localStorage.setItem(PREFS, JSON.stringify({ dark: this.state.dark, pos: this.state.pos })); } catch {}
    if (this.state.menu !== before.menu && this.state.menu === "start" && !this.phone()) this.search.current?.focus({ preventScroll: true });
  }

  loadWeather = async () => {
    try {
      const r = await fetch("/api/weather");
      if (!r.ok) throw new Error("weather");
      const weather = (await r.json()) as Weather;
      if (this.ro) this.setState({ weather, noWeather: false });
    } catch { if (!this.state.weather) this.setState({ noWeather: true }); }
  };
  unlock = () => { try { sessionStorage.setItem(UNLOCKED, "1"); } catch {} this.setState({ phase: "desk" }); this.fromHash(); };
  lock = () => { try { sessionStorage.removeItem(UNLOCKED); } catch {} this.setState({ phase: "lock", menu: "", ctx: null, assist: null, preview: "" }); };
  fromHash() { const id = HASH_APP[location.hash]; if (id) { history.replaceState(null, "", "/"); this.open(id); } }
  phone() { return this.state.vw < 760; }
  calm() { return !this.state.motion || window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
  wait(name: string, ms: number, f: () => void) { clearTimeout(this.timers[name]); this.timers[name] = setTimeout(f, ms); }
  say(toast: string) { this.setState({ toast, menu: "", ctx: null }); this.wait("toast", 3600, () => this.setState({ toast: "" })); }
  copy = (t: string, label: string) => {
    const no = () => this.say(`Couldn't copy. ${label}: ${t}`);
    try { navigator.clipboard.writeText(t).then(() => this.say(`${label} copied: ${t}`), no); } catch { no(); }
  };

  /* ------------------------------------------------ windows */
  keep(w: { x: number; y: number; w: number; h: number }, vw: number, vh: number) {
    const W = Math.min(w.w, vw), H = Math.min(w.h, vh - BAR);
    return { w: W, h: H, x: Math.max(Math.min(w.x, vw - 120), 120 - W), y: Math.max(0, Math.min(w.y, vh - BAR - 40)) };
  }
  open = (id: AppId, extra: Partial<Pick<State, "proj" | "cert">> = {}) => {
    this.setState((s) => {
      const top = s.top + 1, base = { ...extra, top, menu: "" as Menu, q: "", ctx: null, assist: null, preview: "" as const };
      if (s.wins.some((w) => w.id === id)) return { ...s, ...base, wins: s.wins.map((w) => (w.id === id ? { ...w, min: false, closing: false, z: top } : w)) };
      const a = APPS[id], n = s.wins.length, W = Math.min(a.w, s.vw - 24), H = Math.min(a.h, s.vh - BAR - 24);
      const x = Math.max(12, (s.vw - W) / 2 - 40 + (n % 5) * 30), y = Math.max(8, (s.vh - BAR - H) / 2 - 24 + (n % 5) * 26);
      return { ...s, ...base, wins: [...s.wins, { id, x, y: Math.min(y, s.vh - BAR - H), w: W, h: H, z: top, min: false, max: false, tile: null, closing: false }] };
    }, () => winEl(id)?.focus({ preventScroll: true }));
  };
  edit(id: AppId, f: (w: Win) => Partial<Win>) { this.setState((s) => ({ wins: s.wins.map((w) => (w.id === id ? { ...w, ...f(w) } : w)) })); }
  front(id: AppId) {
    if (this.active() === id && !this.state.menu && !this.state.ctx) return;
    this.setState((s) => ({ top: s.top + 1, menu: "", ctx: null, sel: [], wins: s.wins.map((w) => (w.id === id ? { ...w, z: s.top + 1 } : w)) }));
  }
  active(): AppId | "" { return this.state.wins.filter((w) => !w.min && !w.closing).sort((a, b) => b.z - a.z)[0]?.id ?? ""; }
  close = (id: AppId) => {
    this.edit(id, () => ({ closing: true }));
    this.setState({ preview: "" });
    setTimeout(() => this.setState((s) => ({ wins: s.wins.filter((w) => !(w.id === id && w.closing)) })), 170);
  };
  /** Minimise toward the app's own taskbar button. */
  aim(id: AppId) {
    const el = winEl(id), b = document.querySelector(`[data-app="${id}"], [data-app="start"]`)?.getBoundingClientRect();
    if (!el || !b) return;
    el.style.setProperty("--mx", `${b.left + b.width / 2 - (el.offsetLeft + el.offsetWidth / 2)}px`);
    el.style.setProperty("--my", `${b.top + b.height / 2 - (el.offsetTop + el.offsetHeight / 2)}px`);
  }
  mini = (id: AppId) => { this.aim(id); this.edit(id, () => ({ min: true })); this.setState({ preview: "", snap: "" }); };
  toggleMax(id: AppId) { if (!this.phone()) { this.edit(id, (w) => (w.tile ? { tile: null } : { max: !w.max })); this.setState({ snap: "", assist: null }); } }
  showDesk = () => {
    const all = this.state.wins.filter((w) => !w.min);
    all.forEach((w) => this.aim(w.id));
    this.setState((s) => ({ menu: "", assist: null, wins: s.wins.map((w) => ({ ...w, min: all.length > 0 })) }));
  };
  /** Put a window in a zone, then offer the other windows for the zones left over. */
  place(id: AppId, zone: Zone, rest: Zone[], used: AppId[] = []) {
    const now = [...used, id];
    const left = this.state.wins.some((w) => !w.closing && !now.includes(w.id)) ? rest : [];
    this.edit(id, () => ({ tile: zone, max: false, min: false, z: this.state.top + 1 }));
    this.setState((s) => ({ snap: "", top: s.top + 1, assist: left.length ? { zones: left, used: now } : null }));
  }

  down(e: React.PointerEvent, id: AppId, dir = "") {
    if (e.button || this.phone()) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const w = this.state.wins.find((v) => v.id === id)!;
    this.drag = { id, dir, sx: e.clientX, sy: e.clientY, w: { ...w }, live: false, g: null, rect: { x: w.x, y: w.y, w: w.w, h: w.h }, turn: e.clientX, dirx: 0, turns: 0, t: 0 };
  }
  move = (e: React.PointerEvent) => {
    const d = this.drag;
    if (!d) return;
    const { vw, vh } = this.state, H = vh - BAR, el = winEl(d.id)!;
    let dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (!d.live) {
      if (Math.abs(dx) + Math.abs(dy) < 5) return;
      d.live = true;
      if (!d.dir && (d.w.max || d.w.tile)) { d.w.x = d.sx - d.w.w / 2; d.w.y = 0; }
      el.style.transition = "none";
      this.setState({ assist: null, snap: "" });
      this.edit(d.id, () => ({ max: false, tile: null, x: d.w.x, y: d.w.y }));
    }
    const o = d.w, r = d.rect;
    if (d.dir) {
      const minW = 420, minH = 300;
      Object.assign(r, { x: o.x, y: o.y, w: o.w, h: o.h });
      if (d.dir.includes("e")) r.w = Math.max(minW, Math.min(vw - o.x, o.w + dx));
      if (d.dir.includes("s")) r.h = Math.max(minH, Math.min(H - o.y, o.h + dy));
      if (d.dir.includes("w")) { dx = Math.min(o.w - minW, Math.max(-o.x, dx)); r.x = o.x + dx; r.w = o.w - dx; }
      if (d.dir.includes("n")) { dy = Math.min(o.h - minH, Math.max(-o.y, dy)); r.y = o.y + dy; r.h = o.h - dy; }
    } else {
      Object.assign(r, this.keep({ x: o.x + dx, y: o.y + dy, w: o.w, h: o.h }, vw, vh));
      // Title-bar shake: four quick changes of direction minimise everything else.
      const run = e.clientX - d.turn, way = Math.sign(run);
      if (Math.abs(run) > 28 && way !== d.dirx) { if (e.timeStamp - d.t > 450) d.turns = 0; d.turns++; d.dirx = way; d.t = e.timeStamp; d.turn = e.clientX; }
      else if (way === d.dirx) d.turn = e.clientX;
      if (d.turns >= 5) { d.turns = 0; this.shake(d.id); }
      const L = e.clientX < 10, R = e.clientX > vw - 10, T = e.clientY < 6, x = L ? 0 : 0.5;
      const g: Zone | null = L || R ? (e.clientY < 90 ? [x, 0, 0.5, 0.5] : e.clientY > H - 90 ? [x, 0.5, 0.5, 0.5] : [x, 0, 0.5, 1]) : T ? [0, 0, 1, 1] : null;
      if (String(g) !== String(d.g)) { d.g = g; this.setState({ ghost: g }); }
    }
    Object.assign(el.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
  };
  up = () => {
    const d = this.drag;
    this.drag = null;
    if (!d?.live) return;
    const el = winEl(d.id), g = d.g;
    this.edit(d.id, () => (g ? { x: Math.max(12, d.w.x), y: Math.max(8, d.w.y) } : d.rect));
    this.setState({ ghost: null }, () => {
      if (el) el.style.transition = "";
      if (!g) return;
      if (g[2] === 1) this.edit(d.id, () => ({ max: true }));
      else this.place(d.id, g, g[3] === 1 ? [[g[0] ? 0 : 0.5, 0, 0.5, 1]] : []);
    });
  };
  shake(id: AppId) {
    const others = this.state.wins.filter((w) => w.id !== id), any = others.some((w) => !w.min);
    others.forEach((w) => { if (!w.min) this.aim(w.id); });
    this.setState((s) => ({ wins: s.wins.map((w) => (w.id === id ? w : { ...w, min: any })) }));
  }

  /* ------------------------------------------------ desktop icons */
  rows() { return Math.max(1, Math.floor((this.state.vh - BAR - CELL.y) / CELL.h)); }
  cols() { return Math.max(1, Math.floor((this.state.vw - 330) / CELL.w)); }
  spots(): Record<IconId, Cell> {
    const rows = this.rows(), cols = this.cols(), used = new Set<string>(), out = {} as Record<IconId, Cell>;
    const take = (id: IconId, c: Cell) => { const k = `${c.c},${c.r}`; if (c.c < 0 || c.r < 0 || c.r >= rows || c.c >= cols || used.has(k)) return false; used.add(k); out[id] = c; return true; };
    ICONS.forEach((id) => { const p = this.state.pos[id]; if (p) take(id, p); });
    ICONS.forEach((id) => { for (let i = 0; !out[id] && i < 400; i++) take(id, { c: Math.floor(i / rows), r: i % rows }); out[id] ??= { c: 0, r: 0 }; });
    return out;
  }
  iconDown(e: React.PointerEvent, id: IconId) {
    e.stopPropagation();
    this.dragged = false;
    if (e.button || this.phone()) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const add = e.ctrlKey || e.metaKey, has = this.state.sel.includes(id);
    const sel = add ? (has ? this.state.sel.filter((x) => x !== id) : [...this.state.sel, id]) : has ? this.state.sel : [id];
    this.setState({ sel, menu: "", ctx: null });
    this.icoDrag = { sx: e.clientX, sy: e.clientY, live: false, ids: sel, dx: 0, dy: 0 };
  }
  iconMove = (e: React.PointerEvent) => {
    const d = this.icoDrag;
    if (!d) return;
    d.dx = e.clientX - d.sx; d.dy = e.clientY - d.sy;
    if (!d.live && Math.abs(d.dx) + Math.abs(d.dy) < 6) return;
    d.live = this.dragged = true;
    d.ids.forEach((id) => { const el = document.getElementById(`ico-${id}`); if (el) { el.style.transform = `translate(${d.dx}px, ${d.dy}px)`; el.style.opacity = ".7"; } });
  };
  iconUp = () => {
    const d = this.icoDrag;
    this.icoDrag = null;
    if (!d?.live) return;
    d.ids.forEach((id) => { const el = document.getElementById(`ico-${id}`); if (el) { el.style.transform = ""; el.style.opacity = ""; } });
    const at = this.spots(), pos = { ...at } as State["pos"], dc = Math.round(d.dx / CELL.w), dr = Math.round(d.dy / CELL.h);
    const moved = d.ids.map((id) => [id, { c: at[id].c + dc, r: at[id].r + dr }] as const);
    moved.forEach(([id, c]) => {
      const free = !ICONS.some((o) => !d.ids.includes(o) && at[o].c === c.c && at[o].r === c.r);
      if (free && c.c >= 0 && c.r >= 0 && c.r < this.rows() && c.c < this.cols()) pos[id] = c;
    });
    this.setState({ pos });
  };
  openIcon(id: IconId) { if (id === "versions") this.setState({ menu: "ver", ctx: null }); else this.open(id); }
  iconClick(e: React.MouseEvent, id: IconId) {
    e.stopPropagation();
    const touch = (e.nativeEvent as PointerEvent).pointerType === "touch";
    if (this.dragged) return;
    if (this.phone() || touch || e.detail === 0) return this.openIcon(id); // tap or keyboard
    if (e.detail === 1 && !this.hinted) this.wait("hint", 700, () => { if (!this.state.wins.length && !this.state.menu) { this.hinted = true; this.say("Double-click an icon to open it"); } });
  }
  deskDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    this.setState({ menu: "", ctx: null, sel: [], assist: null });
    if (e.button || this.phone() || e.pointerType === "touch") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    this.box = { x: e.clientX, y: e.clientY };
  };
  deskMove = (e: React.PointerEvent) => {
    const b = this.box, m = this.marquee.current;
    if (!b || !m) return;
    const l = Math.min(b.x, e.clientX), t = Math.min(b.y, e.clientY), r = Math.max(b.x, e.clientX), q = Math.max(b.y, e.clientY);
    Object.assign(m.style, { display: "block", left: `${l}px`, top: `${t}px`, width: `${r - l}px`, height: `${q - t}px` });
    const sel = ICONS.filter((id) => { const k = document.getElementById(`ico-${id}`)?.getBoundingClientRect(); return k && k.left < r && k.right > l && k.top < q && k.bottom > t; });
    if (String(sel) !== String(this.state.sel)) this.setState({ sel });
  };
  deskUp = () => { this.box = null; if (this.marquee.current) this.marquee.current.style.display = "none"; };

  /* ------------------------------------------------ menus and keys */
  menu(m: Menu) { this.setState((s) => ({ menu: s.menu === m ? "" : m, ctx: null, q: "", preview: "", assist: null })); }
  popup(e: React.MouseEvent, items: Item[]) {
    e.preventDefault(); e.stopPropagation();
    const h = items.length * 36 + 10;
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect(), key = e.clientX === 0 && e.clientY === 0;
    const x = key ? box.left + 20 : e.clientX, y = key ? box.top + 20 : e.clientY;
    this.setState({ menu: "", preview: "", ctx: { x: Math.max(4, Math.min(x, this.state.vw - 252)), y: Math.max(4, Math.min(y, this.state.vh - BAR - h)), items } }, () => document.querySelector<HTMLElement>(".w11 [role=menu] button")?.focus());
  }
  keys = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || this.state.phase !== "desk") return;
    this.setState({ menu: "", ctx: null, snap: "", assist: null, preview: "" });
  };
  menuKeys = (e: React.KeyboardEvent<HTMLElement>) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const b = [...e.currentTarget.querySelectorAll("button")];
    b[(b.indexOf(document.activeElement as HTMLButtonElement) + step + b.length) % b.length].focus();
  };
  parallax = (e: React.PointerEvent) => {
    if (this.phone() || this.state.phase !== "desk" || e.pointerType === "touch" || this.drag || this.calm()) return;
    const x = e.clientX / this.state.vw - 0.5, y = e.clientY / this.state.vh - 0.5;
    if (this.wall.current) this.wall.current.style.transform = `translate(${-x * 22}px, ${-y * 12}px)`;
    if (this.text.current) this.text.current.style.transform = `translate(${-x * 8}px, ${-y * 5}px)`;
  };
  still() { [this.wall, this.text].forEach((r) => { if (r.current) r.current.style.transform = ""; }); }

  /* ------------------------------------------------ pieces */
  renderWindow(w: Win, act: AppId | "", shell: Shell) {
    const s = this.state, ph = shell.phone, H = s.vh - BAR, a = APPS[w.id], f: Zone | null = ph || w.max ? [0, 0, 1, 1] : w.tile, on = w.id === act;
    const box = f ? { left: f[0] * s.vw, top: f[1] * H, width: f[2] * s.vw, height: f[3] * H } : { left: w.x, top: w.y, width: w.w, height: w.h };
    const stop = (e: React.SyntheticEvent) => e.stopPropagation();
    return (
      <section key={w.id} id={`win-${w.id}`} tabIndex={-1} aria-label={a.name} className={`win ${w.min ? "mn" : ""} ${w.closing ? "cl" : ""} ${f ? "flat" : ""} ${on ? "act" : ""}`} style={{ ...box, zIndex: w.z }} onPointerDown={() => this.front(w.id)} onContextMenu={stop}>
        <header onPointerDown={(e) => this.down(e, w.id)} onPointerMove={this.move} onPointerUp={this.up} onPointerCancel={this.up} onDoubleClick={() => this.toggleMax(w.id)}
          onContextMenu={(e) => this.popup(e, [[f ? "Restore" : "Maximise", () => this.toggleMax(w.id)], ["Minimise", () => this.mini(w.id)], ["Close", () => this.close(w.id)]])}>
          <img src={a.icon} alt="" draggable={false} /><span className="ttl">{a.name}</span>
          <button type="button" className="h cb" onClick={() => this.mini(w.id)} onPointerDown={stop} onDoubleClick={stop} aria-label="Minimise"><svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M0 5.500h10" stroke="currentColor" /></svg></button>
          {!ph && (
            <span className="snapw" onMouseEnter={() => this.wait("snap", 350, () => this.setState({ snap: w.id }))} onMouseLeave={() => this.wait("snap", 300, () => { if (this.state.snap) this.setState({ snap: "" }); })}>
              <button type="button" className="h cb" onClick={() => this.toggleMax(w.id)} onPointerDown={stop} onDoubleClick={stop} aria-label={f ? "Restore" : "Maximise"}><svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" aria-hidden="true"><path d={f ? "M.5 2.500h7v7h-7zM2.500 2.500v-2h7v7h-2" : "M.5.5h9v9h-9z"} /></svg></button>
              {s.snap === w.id && (
                <div className="snap up" onPointerDown={stop} onDoubleClick={stop}>
                  {LAYOUTS.map((zones, i) => (
                    <div key={i} className="lay">{zones.map((z, k) => <button type="button" key={k} aria-label={`Layout ${i + 1}, position ${k + 1}`} style={{ left: `${z[0] * 100}%`, top: `${z[1] * 100}%`, width: `${z[2] * 100}%`, height: `${z[3] * 100}%` }} onClick={() => this.place(w.id, z, zones.filter((_, j) => j !== k))}><i /></button>)}</div>
                  ))}
                </div>
              )}
            </span>
          )}
          <button type="button" className="h cb x" onClick={() => this.close(w.id)} onPointerDown={stop} onDoubleClick={stop} aria-label="Close"><svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M0 0l10 10M10 0L0 10" stroke="currentColor" /></svg></button>
        </header>
        <AppBody id={w.id} s={shell} />
        {!f && ["n", "s", "e", "w", "ne", "nw", "se", "sw"].map((d) => <div key={d} aria-hidden="true" className={`rz rz-${d}`} onPointerDown={(e) => { e.stopPropagation(); this.front(w.id); this.down(e, w.id, d); }} onPointerMove={this.move} onPointerUp={this.up} onPointerCancel={this.up} />)}
      </section>
    );
  }

  renderStart() {
    const { q: raw } = this.state, ph = this.phone(), q = raw.trim().toLowerCase();
    const pins = [...PINNED, "experience" as const, "credits" as const].map((id) => ({ name: APPS[id].name, icon: APPS[id].icon, kind: "App", keys: "", go: () => this.open(id) }));
    const all = [
      ...projects.map((p) => ({ name: p.title, icon: p.logo, kind: "Project", keys: p.summary + p.stack.join(" "), go: () => this.open("projects", { proj: p.slug }) })),
      ...certs.map((c, i) => ({ name: c.title, icon: APPS.certs.icon, kind: "Certificate", keys: c.caption, go: () => this.open("certs", { cert: i }) })),
    ];
    const hits = q ? [...pins, ...all].filter((r) => `${r.name} ${r.keys}`.toLowerCase().includes(q)) : all;
    return (
      <section className="acr up start" aria-label="Start">
        <label className="find"><svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="6.500" cy="6.500" r="5" /><path d="M10.500 10.500L15 15" /></svg>
          <input ref={this.search} value={raw} onChange={(e) => this.setState({ q: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter" && hits[0]) hits[0].go(); }} aria-label="Search projects, certificates and apps" placeholder={ph ? "Search" : "Search projects, certificates and apps"} /></label>
        <div className="start-b">
          {!q && <><b>Pinned</b><div className="pins">{pins.map((i) => <button type="button" key={i.name} className="h" onClick={i.go}><img src={i.icon} alt="" />{i.name}</button>)}</div><b>All projects and certificates</b></>}
          {hits.map((i) => <button type="button" key={i.kind + i.name} className="h hit" onClick={i.go}><img src={i.icon} alt="" /><span className="grow">{i.name}</span><small className="t2">{i.kind}</small></button>)}
          {q && !hits.length && <p className="t2 none">Nothing matches. Try a project name, like Bolo.</p>}
        </div>
        <footer>
          <button type="button" className="h grow" onClick={() => this.open("about")}><img src="/win/vm.svg" alt="" className="face" />{site.name}</button>
          <button type="button" className="h" onClick={() => this.menu("ver")}><img src="/win/i-versions.svg" alt="" />Switch version</button>
          <button type="button" className="h ib" onClick={this.lock} aria-label="Lock" title="Lock"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><rect x="2.500" y="7" width="11" height="7.500" rx="1.500" /><path d="M5 7V4.500a3 3 0 0 1 6 0V7" /></svg></button>
        </footer>
      </section>
    );
  }

  renderQuick() {
    const s = this.state;
    const tiles: [string, boolean, string, () => void][] = [
      ["Dark mode", s.dark, "M15.500 11A7 7 0 1 1 7 2.500 5.500 5.500 0 0 0 15.500 11z", () => this.setState({ dark: !s.dark })],
      ["Night light", s.warm, "M9 2a5 5 0 0 0-3 9v2.500h6V11a5 5 0 0 0-3-9zM7 16h4", () => this.setState({ warm: !s.warm })],
      ["Motion", s.motion, "M2 6h9M2 9h13M2 12h7", () => { this.setState({ motion: !s.motion }); this.still(); }],
    ];
    return (
      <section className="acr up fly" aria-label="Quick settings">
        <div className="tiles">{tiles.map(([name, on, d, go]) => <div key={name}><button type="button" className={`btn ${on ? "pri" : ""}`} aria-pressed={on} aria-label={name} onClick={go}><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d={d} /></svg></button>{name}</div>)}</div>
        <label className="slide"><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="9" cy="9" r="3.500" /><path d="M9 1v2M9 15v2M1 9h2M15 9h2M3.300 3.300l1.500 1.500M13.200 13.200l1.500 1.500M14.700 3.300l-1.500 1.500M4.800 13.200l-1.500 1.500" /></svg><input type="range" min="40" max="100" value={s.bright} onChange={(e) => this.setState({ bright: +e.target.value })} aria-label="Brightness" /></label>
        <VolumeRow />
      </section>
    );
  }

  renderCalendar(long: string) {
    const n = this.state.now, y = n.getFullYear(), m = n.getMonth(), lead = (new Date(y, m, 1).getDay() + 6) % 7, len = new Date(y, m + 1, 0).getDate();
    return (
      <section className="acr up fly" aria-label="Calendar">
        <div className="cal-h">{long}</div>
        <div className="cal">{["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => <span key={d} className="t2">{d}</span>)}{Array.from({ length: lead }, (_, i) => <span key={`e${i}`} />)}{Array.from({ length: len }, (_, i) => <span key={i} className={i + 1 === n.getDate() ? "today" : ""} aria-current={i + 1 === n.getDate() ? "date" : undefined}>{i + 1}</span>)}</div>
      </section>
    );
  }

  renderTask() {
    const wins = this.state.wins.filter((w) => !w.closing), k = this.phone() ? 150 : 260;
    return (
      <section className="task fd" aria-label="Task view" onClick={() => this.setState({ menu: "" })}>
        {!wins.length && <p>No open windows</p>}
        {wins.map((w) => (
          <div key={w.id} className="tcard acr" onClick={(e) => e.stopPropagation()}>
            <div className="tc-h"><img src={APPS[w.id].icon} alt="" /><span className="grow">{APPS[w.id].name}</span><button type="button" className="h x ib sm" aria-label={`Close ${APPS[w.id].name}`} onClick={() => this.close(w.id)}>✕</button></div>
            <button type="button" aria-label={`Switch to ${APPS[w.id].name}`} onClick={() => this.open(w.id)}><Thumb id={w.id} w={k} h={k * 0.66} /></button>
          </div>
        ))}
      </section>
    );
  }

  render() {
    const s = this.state, ph = this.phone(), H = s.vh - BAR, act = this.active();
    const time = s.now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }), long = s.now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
    const wall = s.dark ? "/win/wallnight.webp" : "/win/wallday.webp";
    const sky = s.dark ? "linear-gradient(#030716, #0b1536 30%, #1d2f66 54%)" : "linear-gradient(#2a68d8, #8dbcf5 30%, #ffdcc4 54%)";
    const horizon = Math.max(s.vh, s.vw * 0.5625) * 0.465 - s.vh * 0.001;
    const hero = ph ? s.vw * 0.185 : Math.max(60, Math.min(s.vw * 0.105, s.vh * 0.2, 210, (s.vh - horizon - 24) / 2));
    const shell: Shell = { phone: ph, proj: s.proj, setProj: (proj) => this.setState({ proj }), cert: s.cert, setCert: (cert) => this.setState({ cert }), copy: this.copy };
    const spots = this.spots(), desk = s.phase === "desk";
    const barApps = ph ? PINNED.slice(0, 4) : [...PINNED, ...s.wins.map((w) => w.id).filter((id) => !PINNED.includes(id))];
    const sys = (name: string, icon: string, m: Menu) => <button type="button" data-app={m} className={`h tb ${s.menu === m ? "on" : ""}`} aria-label={name} aria-expanded={s.menu === m} onClick={() => this.menu(m)}><img src={icon} alt="" draggable={false} /><span className="tip acr">{name}</span></button>;
    return (
      <div ref={this.root} className={`w11 ${s.dark ? "dk" : "lt"} ${s.motion ? "" : "calm"} ${fallback.variable}`} onPointerMove={this.parallax}>
        <h1 className="sr-only">{site.name}</h1>
        <div aria-hidden="true" className="fill" style={{ background: sky }} />
        <div ref={this.text} aria-hidden="true" className="disp hero" style={{ bottom: horizon, fontSize: hero }}><span>Build.</span><span>Innovate.</span></div>
        <img ref={this.wall} src={wall} alt="" draggable={false} className="wall" />

        {desk && (
          <main className="fd">
            <div className={`desk ${ph ? "ph" : ""}`} onPointerDown={this.deskDown} onPointerMove={this.deskMove} onPointerUp={this.deskUp} onPointerCancel={this.deskUp}
              onContextMenu={(e) => this.popup(e, [["Open projects", () => this.open("projects")], ["View resume", () => this.open("resume")], [s.dark ? "Use day wallpaper" : "Use night wallpaper", () => this.setState({ dark: !s.dark })], ["Arrange icons", () => this.setState({ pos: {} })], ["Switch version", () => this.menu("ver")], ["Lock", this.lock]])}>
              {ICONS.map((id) => (
                <button type="button" key={id} id={`ico-${id}`} className={`ic ${s.sel.includes(id) ? "sel" : ""}`} style={ph ? undefined : { left: CELL.x + spots[id].c * CELL.w, top: CELL.y + spots[id].r * CELL.h }}
                  onPointerDown={(e) => this.iconDown(e, id)} onPointerMove={this.iconMove} onPointerUp={this.iconUp} onPointerCancel={this.iconUp} onClick={(e) => this.iconClick(e, id)} onDoubleClick={() => { if (!ph) { clearTimeout(this.timers.hint); this.openIcon(id); } }}
                  onContextMenu={(e) => { this.icoDrag = null; this.popup(e, [["Open", () => this.openIcon(id)]]); }}>
                  <img src={iconOf(id).icon} alt="" draggable={false} />{iconOf(id).name}
                </button>
              ))}
              <div ref={this.marquee} className="marq" aria-hidden="true" />
              <Widgets time={time} date={long} wall={wall} phone={ph} roomy={H > 640 && !ph} tall={H > 760 && !ph} weather={s.weather} failed={s.noWeather} onClock={() => this.menu("cal")} onRefile={() => this.open("projects", { proj: projects[0].slug })} onCredits={() => this.open("credits")} />
            </div>

            {s.ghost && <div className="ghost acr" style={{ left: s.ghost[0] * s.vw + 6, top: s.ghost[1] * H + 6, width: s.ghost[2] * s.vw - 12, height: s.ghost[3] * H - 12 }} />}
            {s.wins.map((w) => this.renderWindow(w, act, shell))}

            {s.assist && (() => {
              const [z, ...rest] = s.assist.zones, W = z[2] * s.vw, k = Math.min(220, W / 2 - 30);
              return (
                <section className="assist acr fd" aria-label="Choose a window for this space" style={{ left: z[0] * s.vw + 6, top: z[1] * H + 6, width: W - 12, height: z[3] * H - 12 }} onClick={() => this.setState({ assist: null })}>
                  {s.wins.filter((w) => !w.closing && !s.assist!.used.includes(w.id)).map((w) => (
                    <button type="button" key={w.id} className="tcard h" onClick={(e) => { e.stopPropagation(); this.place(w.id, z, rest, s.assist!.used); }}><span className="tc-h"><img src={APPS[w.id].icon} alt="" />{APPS[w.id].name}</span><Thumb id={w.id} w={k} h={k * 0.66} /></button>
                  ))}
                </section>
              );
            })()}
            {s.menu === "task" && this.renderTask()}
            {s.menu === "start" && this.renderStart()}
            {s.menu === "quick" && this.renderQuick()}
            {s.menu === "cal" && this.renderCalendar(long)}
            {s.menu === "ver" && (
              <section className="acr up vers" aria-label="Switch version" onKeyDown={this.menuKeys}><h2>Switch version</h2>
                {VERSIONS.map((v) => <button type="button" key={v.id} className={`h ${v.id === "win" ? "on" : ""}`} aria-current={v.id === "win"} onClick={() => (v.id === "win" ? this.menu("") : setMode(v.id))}><VersionIcon id={v.id} size={36} /><span><b>{v.name}</b><small className="t2">{v.id === "win" ? "You're here" : v.line}</small></span></button>)}
              </section>
            )}
            {s.ctx && <div className="acr up ctx" role="menu" style={{ left: s.ctx.x, top: s.ctx.y }} onKeyDown={this.menuKeys}>{s.ctx.items.map(([name, go]) => <button type="button" role="menuitem" key={name} className="h" onClick={() => this.setState({ ctx: null }, go)}>{name}</button>)}</div>}

            <footer className="acr taskbar" onPointerDown={() => { if (s.ctx || s.assist) this.setState({ ctx: null, assist: null }); }}>
              {!ph && s.vw > 900 && <div className="tw"><WeatherIcon w={s.weather} size={26} /><span>{s.weather ? `${s.weather.temp}°C` : "--"}<span className="t2">{s.weather ? weatherText(s.weather.code) : "Weather"}</span></span></div>}
              <nav aria-label="Taskbar">
                {sys("Start", "/win/i-start.svg", "start")}
                {!ph && sys("Task view", "/win/i-task.svg", "task")}
                {barApps.map((id) => {
                  const w = s.wins.find((v) => v.id === id && !v.closing), on = !!w && act === id;
                  return (
                    <span key={id} className="tbw" onMouseEnter={() => { if (w && !ph) this.wait("pre", 380, () => this.setState({ preview: id, menu: "", ctx: null })); }} onMouseLeave={() => this.wait("pre", 220, () => { if (this.state.preview) this.setState({ preview: "" }); })}>
                      <button type="button" data-app={id} className={`h tb ${on ? "on" : ""} ${w ? "run" : ""}`} aria-label={`${APPS[id].name}${w ? ", open" : ""}`} onClick={() => { clearTimeout(this.timers.pre); if (on) this.mini(id); else this.open(id); }}
                        onContextMenu={(e) => this.popup(e, w ? [["Show window", () => this.open(id)], [w.min ? "Restore" : "Minimise", () => (w.min ? this.open(id) : this.mini(id))], ["Close window", () => this.close(id)]] : [[`Open ${APPS[id].name}`, () => this.open(id)]])}>
                        <img src={APPS[id].icon} alt="" draggable={false} />{!w && <span className="tip acr">{APPS[id].name}</span>}
                      </button>
                      {w && s.preview === id && <div className="prev acr up"><div className="tc-h"><img src={APPS[id].icon} alt="" /><span className="grow">{APPS[id].name}</span><button type="button" className="h x ib sm" aria-label={`Close ${APPS[id].name}`} onClick={() => this.close(id)}>✕</button></div><button type="button" tabIndex={-1} aria-label={`Show ${APPS[id].name}`} onClick={() => this.open(id)}><Thumb id={id} w={210} h={138} /></button></div>}
                    </span>
                  );
                })}
                {sys("Switch version", "/win/i-versions.svg", "ver")}
              </nav>
              {!ph && (
                <div className="tray">
                  <button type="button" className="h" onClick={() => this.menu("quick")} aria-label="Quick settings"><svg width="58" height="16" viewBox="0 0 58 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><path d="M1 6a10 10 0 0 1 14 0M3.500 8.800a6.500 6.500 0 0 1 9 0M6 11.500a3 3 0 0 1 4 0" /><path d="M21 6h2.500L27 3v10l-3.500-3H21zM30 5.500a4 4 0 0 1 0 5" /><rect x="38" y="4" width="16" height="8.500" rx="2" /><path d="M56.500 7v2.500M40.500 6.500h8v3.500h-8z" fill="currentColor" /></svg></button>
                  <button type="button" className="h clock" onClick={() => this.menu("cal")} aria-label="Date and calendar">{time}<br />{s.now.toLocaleDateString("en-GB")}</button>
                  <button type="button" className="h desk-b" onClick={this.showDesk} aria-label="Show desktop" title="Show desktop" />
                </div>
              )}
            </footer>
            <div aria-hidden="true" className="fill night" style={{ background: s.warm ? "rgba(255,186,110,.55)" : "transparent" }} />
            <div aria-hidden="true" className="fill dim" style={{ opacity: ((100 - s.bright) / 100) * 0.8 }} />
          </main>
        )}
        {s.toast && <div className="acr up toast" role="status">{s.toast}</div>}
        {!desk && <Lock now={s.now} wall={wall} sky={sky} phone={ph} onDone={this.unlock} />}
      </div>
    );
  }
}
