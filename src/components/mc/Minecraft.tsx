"use client";
import { Component, createRef } from "react";
import "./mc.css";
import PixelIcon from "@/components/PixelIcon";
import VersionIcon from "@/components/VersionIcon";
import { VERSIONS, markReady, setMode } from "@/lib/mode";
import { background, isPlaying, leaveBackground, pause as stopMusic, play, setVolume, useMusic } from "@/lib/music";
import { Engine, type EngineEvent, type TimeMode } from "./engine/engine";
import { SPOTS } from "./engine/route";
import { site } from "@/content/site";
import Content, { Glyph, MusicPlayer } from "./Content";
import CvViewer from "./CvViewer";
import Stills from "./Stills";
import { ADVANCEMENTS, ICONS, PLACES, USES, buildPics, certs, contacts, cv, projects } from "./data";
import { call, chime, click, closeSound, dig, pop, setSound, step } from "./sound";

/* What the visitor has done and chosen, kept on their own device. */
type Saved = { seen: number[]; adv: string[]; mined: Record<string, number>; gfx: "auto" | "fancy" | "fast"; time: TimeMode; sound: boolean; music: boolean; fov: number; hand: boolean };
const FRESH: Saved = { seen: [], adv: [], mined: {}, gfx: "auto", time: "journey", sound: true, music: true, fov: 70, hand: false };
const KEY = "vm-world", AT = "vm-world-at";
function read(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Saved>, list = <T,>(x: unknown, ok: (y: unknown) => y is T): T[] => (Array.isArray(x) ? x.filter(ok) : []);
    return { seen: list(v.seen, (y): y is number => Number.isInteger(y) && (y as number) >= 0 && (y as number) < 9), adv: list(v.adv, (y): y is string => ADVANCEMENTS.some((a) => a.id === y)),
      mined: v.mined && typeof v.mined === "object" ? Object.fromEntries(Object.entries(v.mined).filter(([, n]) => Number.isFinite(n))) : {}, gfx: v.gfx === "fancy" || v.gfx === "fast" ? v.gfx : "auto", time: v.time === "day" || v.time === "night" ? v.time : "journey",
      sound: v.sound !== false, music: v.music !== false, fov: Math.max(50, Math.min(100, Number(v.fov) || 70)), hand: v.hand === true };
  } catch { return FRESH; }
}
type Screen = "load" | "title" | "play" | "panel" | "inventory" | "pause" | "options" | "credits" | "advancements" | "versions" | "music" | "cert" | "cv" | "relock" | "help" | "contact";
type State = { screen: Screen; back: Screen; explore: boolean; place: number; shown: boolean; load: number; label: string; block: string; slot: number; slug: string; cert: number; toast: { id: number; title: string; text: string; icon: number } | null; note: string; stills: "" | "motion" | "error"; fade: boolean; saved: Saved; phone: boolean; touch: boolean };

const DISCLAIMER = "Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft. The world, textures and sounds are original.";
const HELP: [string, string][] = [["Scroll, swipe or arrow keys", "Walk to the next place"], ["1 to 9", "Go to a place"], ["E", "Inventory"], ["H", "Hide or show the text"], ["F", "Hand torch"], ["M", "Music on or off"], ["Esc", "Menu"]];
const HELP_X: [string, string][] = [["W A S D and mouse", "Move and look"], ["Space, Shift", "Jump, run"], ["Left click or Enter", "Use things (click the giant tree for contact links), hold to break blocks"], ["Wheel, then right click", "Pick a place and travel there"], ["E, M, Esc", "Inventory, music, menu"]];

export default class Minecraft extends Component<object, State> {
  stage = createRef<HTMLDivElement>(); side = createRef<HTMLElement>(); dialog = createRef<HTMLDivElement>();
  engine: Engine | null = null; canvas: HTMLCanvasElement | null = null; run = 0;
  locked = false; freeing = false; timers: number[] = []; from: HTMLElement | null = null; downAt = { x: 0, y: 0, moved: false }; toasts: string[] = [];
  state: State = { screen: "load", back: "title", explore: false, place: -1, shown: true, load: 0, label: "", block: "", slot: 0, slug: "", cert: 0, toast: null, note: "", fade: false, saved: read(),
    stills: matchMedia("(prefers-reduced-motion: reduce)").matches ? "motion" : "", phone: innerWidth < 760, touch: matchMedia("(pointer: coarse)").matches };

  /* ------------------------------------------------------------ life */
  componentDidMount() {
    setSound(this.state.saved.sound);
    document.documentElement.classList.add("mc-on");
    window.addEventListener("keydown", this.keys); window.addEventListener("resize", this.resize);
    for (const e of ["click", "keydown", "touchend"]) window.addEventListener(e, this.tune); document.addEventListener("visibilitychange", this.hidden);
    if (!this.state.stills) this.boot();
  }
  componentDidUpdate(_: object, was: State) {
    const s = this.state;
    if (s.saved !== was.saved) try { localStorage.setItem(KEY, JSON.stringify(s.saved)); } catch {}
    if (s.screen !== was.screen) {
      this.engine?.setPaused(!["play", "title", "load"].includes(s.screen));
      if (this.modal()) (this.dialog.current?.querySelector<HTMLElement>("[data-first]") ?? this.dialog.current?.querySelector<HTMLElement>("button, a, input"))?.focus({ preventScroll: true });
      else if (s.screen === "play") (this.from?.isConnected ? this.from : this.stage.current)?.focus({ preventScroll: true });
    }
    if (s.place !== was.place || s.shown !== was.shown || s.phone !== was.phone || s.explore !== was.explore || s.screen !== was.screen) this.fit();
  }
  componentWillUnmount() {
    this.run++;
    this.engine?.dispose(); this.canvas?.remove(); this.engine = null;
    window.removeEventListener("keydown", this.keys); window.removeEventListener("resize", this.resize);
    this.timers.forEach(clearTimeout); this.timers = []; document.documentElement.classList.remove("mc-on"); closeSound(); leaveBackground();
    for (const e of ["click", "keydown", "touchend"]) window.removeEventListener(e, this.tune); document.removeEventListener("visibilitychange", this.hidden);
  }
  /** Soft music from the first click, tap or key on: browsers don't allow it earlier. */
  tuned = false; quiet = false;
  tune = () => { if (this.tuned || !this.state.saved.music || this.state.screen === "load" || navigator.userActivation?.isActive === false) return; this.tuned = true; background(); };
  /** The music rests while the visitor is in another tab. */
  hidden = () => { if (document.hidden) { this.quiet = isPlaying(); if (this.quiet) stopMusic(); } else if (this.quiet) { this.quiet = false; play(); } };
  music = (on: boolean) => { this.tuned = true; this.save({ music: on }); if (on) background(); else stopMusic(); };
  later(f: () => void, ms: number) { this.timers.push(window.setTimeout(f, ms)); }
  boot = async () => {
    const run = ++this.run, s = this.state, fail = (e: unknown) => { if (run !== this.run) return; console.warn("3D world not available:", e); this.engine?.dispose(); this.engine = null; this.canvas?.remove(); this.setState({ stills: "error", screen: "play", explore: false }); };
    try {
      const c = document.createElement("canvas"); // a new one each time: a released canvas can't be used again
      this.canvas = c; this.stage.current!.append(c);
      const css = getComputedStyle(document.documentElement), pics = buildPics(css.getPropertyValue("--font-pixel"));
      const e = new Engine({ canvas: c, touch: s.touch, name: ["VANSHDEEP", "MISHRA"], pics, uses: USES, on: (x) => { if (run === this.run) this.on(x, fail); } });
      this.engine = e;
      Object.assign(c, { engine: e }); // for the picture and speed scripts
      this.quality(s.saved.gfx); e.setTime(s.saved.time); e.setHand(s.saved.hand); e.setFov(s.saved.fov);
      markReady();
      await e.load((load) => { if (run === this.run) this.setState({ load }); });
      if (run !== this.run) return;
      this.quality(s.saved.gfx);
      let at = PLACES.findIndex((p) => `#${p.hash}` === location.hash);
      if (at < 0) try { at = Number(sessionStorage.getItem(AT) ?? -1); } catch {}
      if (at >= 0 && at < 9) { e.jump(at); this.setState({ screen: "play" }); } else this.setState({ screen: "title" });
      e.start();
    } catch (e) { fail(e); }
  };
  quality(g: Saved["gfx"]) {
    const n = navigator as Navigator & { deviceMemory?: number }, weak = (n.hardwareConcurrency || 8) <= 4 || (n.deviceMemory ?? 8) <= 3;
    this.engine?.setQuality(g === "fancy" || (g === "auto" && !weak)); this.engine?.watchSpeed(g === "auto" && !weak);
  }
  resize = () => { this.engine?.resize(); this.setState({ phone: innerWidth < 760 }, this.fit); };
  /** Centre the view on the part of the screen the reading panel leaves free. */
  fit = () => {
    const s = this.state, el = this.side.current;
    if (!this.engine || !el || s.screen === "title" || s.explore) { this.engine?.setPanel(0, 0); return; }
    if (s.phone) this.engine.setPanel(0, 1 - el.offsetTop / innerHeight); else this.engine.setPanel(1 - el.offsetLeft / innerWidth, 0);
  };
  modal = () => !["load", "title", "play"].includes(this.state.screen);

  /* ------------------------------------------------------------ world events */
  on(e: EngineEvent, fail: (e: unknown) => void) {
    const s = this.state;
    switch (e.type) {
      case "place": this.arrive(e.i); break;
      case "move": if (s.place !== -1) this.setState({ place: -1 }); break;
      case "hover": this.setState({ label: e.label }); if (this.canvas) this.canvas.style.cursor = e.label && !s.explore ? "pointer" : ""; break;
      case "block": this.setState({ block: e.name }); break;
      case "use": this.act(e.id); break;
      case "fade": this.setState({ fade: e.on }); break;
      case "hit": dig(e.name); break;
      case "step": step(e.name, e.force); break;
      case "call": call(e.kind, e.pan, e.far); break;
      case "broke": { pop(e.name); const m = s.saved.mined; this.save({ mined: { ...m, [e.name]: (m[e.name] ?? 0) + 1 } }); this.win("mine"); if (e.name === "Diamond Ore") this.win("diamond"); break; }
      case "lost": fail(new Error("graphics context lost")); break;
      case "slow": this.engine?.setQuality(false); this.say("Switched to fast graphics to keep things smooth"); break;
      case "lock":
        if (e.on) { this.locked = true; this.setState({ screen: "play" }); }
        else if (this.freeing) { this.freeing = false; this.locked = false; }
        else if (this.locked) { this.locked = false; if (s.screen === "play") this.setState({ screen: "pause" }); }
        else if (s.explore) this.setState({ screen: "relock" });
    }
  }
  arrive(i: number) {
    const s = this.state, fresh = !s.saved.seen.includes(i), seen = fresh ? [...s.saved.seen, i] : s.saved.seen;
    try { sessionStorage.setItem(AT, String(i)); } catch {}
    this.setState({ place: i, slot: i, slug: i === 1 ? s.slug : "" }); if (fresh) this.save({ seen });
    if (i) this.win("walk");
    if (seen.length === 9) this.win("all"); else if (fresh && s.explore) this.say(`You found: ${PLACES[i].name}`);
  }
  save(p: Partial<Saved>) { this.setState((s) => ({ saved: { ...s.saved, ...p } })); }
  win(id: string) {
    if (this.state.saved.adv.includes(id) || this.toasts.includes(id)) return;
    this.toasts.push(id); this.setState((s) => ({ saved: { ...s.saved, adv: [...s.saved.adv, id] } }));
    if (this.toasts.length === 1) this.nextToast();
  }
  nextToast = () => {
    const a = ADVANCEMENTS.find((x) => x.id === this.toasts[0]); if (!a) return;
    chime(); this.setState({ toast: { id: Date.now(), title: a.title, text: a.text, icon: a.icon } });
    this.later(() => { this.toasts.shift(); this.setState({ toast: null }); this.later(this.nextToast, 250); }, 3800);
  };
  say(note: string) { this.setState({ note }); this.later(() => this.setState((s) => (s.note === note ? { note: "" } : null)), 3200); }

  /* ------------------------------------------------------------ actions */
  act = (id: string) => {
    const [kind, v] = id.split(":"), s = this.state;
    click();
    if (kind === "project") { this.setState({ slug: v, shown: true }, () => { this.side.current?.scrollTo(0, 0); this.side.current?.querySelector<HTMLElement>(v ? ".mc-back" : ".mc-row")?.focus({ preventScroll: true }); }); if (v) this.win("project"); if (s.explore) this.open("panel"); else if (s.screen !== "play") this.setState({ screen: "play" }); if (!s.explore && s.place !== 1 && !s.stills) this.go(1); }
    else if (kind === "place") { if (s.explore && +v === s.place) this.open("panel"); else if (!s.explore && +v === s.place) this.setState({ shown: true, screen: "play" }); else this.go(+v); }
    else if (kind === "cert") { this.setState({ cert: +v }); this.open("cert"); }
    else if (kind === "contact") this.open("contact");
    else if (kind === "music") { this.music(true); this.win("music"); this.open("music"); }
    else if (kind === "link") { const k = contacts[+v]; if (k.copy) this.copy(k.copy, k.label); else if (k.href?.startsWith("mailto:")) location.href = k.href; else { this.free(); window.open(k.href, "_blank", "noopener,noreferrer"); } }
    else if (kind === "cv" && cv) { this.win("cv"); this.open("cv"); }
    else if (kind === "dl" && cv) { this.win("cv"); const a = document.createElement("a"); a.href = cv.file; a.download = cv.file.split("/").pop()!; document.body.append(a); a.click(); a.remove(); this.say("Downloading the CV"); }
  };
  copy(t: string, label: string) { const no = () => this.say(`${label}: ${t}`); try { navigator.clipboard.writeText(t).then(() => this.say(`${label} name copied: ${t}`), no); } catch { no(); } }
  go(i: number) {
    if (this.state.stills) { document.getElementById(`mc-still-${i}`)?.scrollIntoView({ behavior: this.state.stills === "motion" ? "auto" : "smooth" }); this.setState({ screen: "play" }); return; }
    if (this.state.explore) { this.engine?.warp(i); this.resume(); return; }
    this.engine?.setTitle(false); this.setState({ screen: "play", shown: true }); this.engine?.go(i);
  }
  begin = () => { click(); this.engine?.setTitle(false); this.engine?.jump(0); this.setState({ screen: "play" }); };
  explore = () => {
    click(); const e = this.engine; if (!e) return;
    if (this.state.screen === "title") e.jump(0);
    e.setTitle(false); e.frame(performance.now());
    this.setState({ explore: true, screen: "relock", label: "" }); this.win("explore"); e.enterExplore();
  };
  endExplore = () => { click(); this.freeing = this.locked; this.engine?.leaveExplore(); this.setState({ explore: false, screen: "play", shown: true }); };
  /** Let go of the mouse on purpose, without that counting as "pause". */
  free() { if (this.locked) { this.freeing = true; document.exitPointerLock(); this.setState((s) => (s.screen === "play" ? { screen: "relock" } : null)); } }
  open(screen: Screen) {
    this.setState((s) => ({ screen, back: ["inventory", "play", "load", "panel", "music", "cert", "contact", "relock"].includes(s.screen) ? "play" : s.screen === "title" ? "title" : s.screen === screen ? s.back : s.screen === "pause" ? "pause" : s.back }));
    if (this.state.screen === "play") this.from = document.activeElement as HTMLElement | null;
    if (this.locked) { this.freeing = true; document.exitPointerLock(); }
  }
  close = () => { click(); const b = this.state.back; if (this.state.screen === "pause" || b === "play" || b === "load") this.resume(); else this.setState({ screen: b, back: "play" }); };
  resume = () => { if (this.state.explore) { this.setState({ screen: "relock" }); this.engine?.setPaused(false); this.engine?.lockPointer(); } else this.setState({ screen: "play" }); };

  /* ------------------------------------------------------------ input */
  keys = (e: KeyboardEvent) => {
    const s = this.state, t = e.target instanceof HTMLElement ? e.target : null, typing = !!t?.closest("input, textarea, select");
    if (e.ctrlKey || e.metaKey || e.altKey || s.screen === "load") return;
    if (e.key === "Escape") { if (s.screen === "title") return; e.preventDefault(); if (s.screen === "relock") { this.setState({ screen: "pause" }); return; } if (this.modal()) this.close(); else if (!s.stills || s.screen === "play") this.open("pause"); return; }
    if (e.key === "Tab" && this.modal()) { // keep the focus inside an open window
      const all = [...(this.dialog.current?.querySelectorAll<HTMLElement>("button, a[href], input") ?? [])].filter((x) => x.offsetParent), i = all.indexOf(document.activeElement as HTMLElement);
      if (all.length && (i < 0 || (e.shiftKey ? i === 0 : i === all.length - 1))) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0].focus(); }
      return;
    }
    if (typing) return;
    const k = e.key.toLowerCase();
    if (k === "m" && !t?.closest("input")) { e.preventDefault(); this.music(!isPlaying()); return; }
    if (k === "e" && (s.screen === "play" || s.screen === "inventory")) { e.preventDefault(); if (s.screen === "play") { click(); this.open("inventory"); } else this.close(); return; }
    if (s.screen !== "play" || s.stills) return;
    if (k === "enter" && s.explore && !t?.closest("button, a")) { e.preventDefault(); this.engine?.use(); }
    else if (/^[1-9]$/.test(k)) { if (s.explore) this.setState({ slot: +k - 1 }); else { click(); this.go(+k - 1); } }
    else if (k === "f") { this.engine?.setHand(!s.saved.hand); this.save({ hand: !s.saved.hand }); }
    else if (!s.explore) {
      if (k === "h") this.setState({ shown: !s.shown });
      const d = { arrowdown: 1, arrowright: 1, pagedown: 1, arrowup: -1, arrowleft: -1, pageup: -1 }[k] ?? (k === " " && !t?.closest("button, a") ? 1 : 0);
      if (d && !(t?.closest(".mc-side") && /arrow(up|down)|page/.test(k))) { e.preventDefault(); if (!e.repeat) this.step(d); }
    }
  };
  step(d: number) { const at = this.state.place >= 0 ? this.state.place : this.state.slot; this.go(Math.max(0, Math.min(8, at + d))); }
  /** Wheel and swipe anywhere: a reading panel scrolls while it can, otherwise the gesture walks. */
  bind = (el: HTMLDivElement | null) => {
    if (!el) return;
    const canScroll = (t: EventTarget | null, d: number) => { const p = t instanceof Element ? t.closest(".mc-side") : null; return !!p && (d > 0 ? p.scrollTop + p.clientHeight < p.scrollHeight - 1 : p.scrollTop > 0); };
    const off = (t: EventTarget | null) => this.state.screen !== "play" || (t instanceof Element && !!t.closest(".mc-over"));
    let read = 0, ty = 0, y0 = 0, kind: "" | "read" | "walk" = "", going = false;
    el.addEventListener("wheel", (e) => {
      if (off(e.target)) return;
      const s = this.state, d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
      if (!s.explore && canScroll(e.target, d)) { read = e.timeStamp; return; }
      e.preventDefault();
      if (e.timeStamp - read < 250) { read = e.timeStamp; return; } // the tail of a panel scroll must not start a walk
      if (s.explore) { if (Math.abs(d) > 4) this.setState({ slot: (s.slot + (d > 0 ? 1 : 8)) % 9 }); } else this.engine?.nudge(Math.max(-0.25, Math.min(0.25, d * 0.0022)));
    }, { passive: false });
    el.addEventListener("touchstart", (e) => { ty = y0 = e.touches[0].clientY; kind = ""; going = false; }, { passive: true });
    el.addEventListener("touchmove", (e) => {
      if (off(e.target) || e.touches.length > 1) return;
      const y = e.touches[0].clientY, d = ty - y;
      if (!kind && d) kind = canScroll(e.target, d) ? "read" : "walk";
      if (kind !== "walk") return;
      if (e.cancelable) e.preventDefault();
      if (Math.abs(y - y0) > 9) { this.engine?.nudge((d / innerHeight) * 1.9, !going); going = true; }
      ty = y;
    }, { passive: false });
  };
  down = (e: React.PointerEvent) => { if (e.button) return; this.downAt = { x: e.clientX, y: e.clientY, moved: false }; if (this.state.screen !== "play") return; this.engine?.point(e.clientX, e.clientY); this.engine?.press(true); };
  move = (e: React.PointerEvent) => { if (Math.hypot(e.clientX - this.downAt.x, e.clientY - this.downAt.y) > 9 && !this.state.explore && !this.downAt.moved) { this.downAt.moved = true; if (e.pointerType === "touch") this.engine?.press(false); } this.engine?.point(e.clientX, e.clientY); };
  up = (e: React.PointerEvent) => { this.engine?.press(false); if (e.pointerType === "touch") this.engine?.point(-9999, -9999, false); };
  tap = (e: React.MouseEvent) => { if (this.state.screen !== "play" || (this.downAt.moved && !this.state.explore)) return; this.engine?.point(e.clientX, e.clientY); this.engine?.use(); if (this.state.touch) this.engine?.point(-9999, -9999, false); };
  menu = (e: React.MouseEvent) => { e.preventDefault(); if (this.state.explore && this.state.screen === "play") { click(); this.engine?.warp(this.state.slot); } };

  /* ------------------------------------------------------------ view */
  render() {
    const s = this.state, playing = s.screen !== "load" && s.screen !== "title", i = s.place;
    if (s.stills) return (
      <div className="mcw mcw-stills"><Stills act={this.act} slug={s.slug} menu={() => this.open("pause")} world={s.stills === "motion" ? () => this.setState({ stills: "", screen: "load", load: 0 }, this.boot) : undefined}
        why={s.stills === "motion" ? "Shown as pictures because your device asks for less motion." : "Shown as pictures because 3D isn't available in this browser."} />{this.windows()}{this.messages()}</div>
    );
    return (
      <div ref={this.bind} className={`mcw${s.phone ? " mc-phone" : ""}`}>
        <div ref={this.stage} className="mc-stage" tabIndex={-1} aria-hidden="true" onPointerDown={this.down} onPointerMove={this.move} onPointerUp={this.up} onPointerCancel={this.up} onPointerLeave={() => this.engine?.point(-9999, -9999, false)} onClick={this.tap} onContextMenu={this.menu} />
        <div className={`mc-fade${s.fade ? " on" : ""}`} aria-hidden="true" />
        {s.screen === "load" && <div className="mc-loading" role="status"><p>Building the world</p><span className="mc-bar"><i style={{ width: `${Math.round(s.load * 100)}%` }} /></span><p>{Math.round(s.load * 100)}%</p><button type="button" className="mc-btn" onClick={() => setMode("normal")}>Open the normal site</button></div>}
        {s.screen === "title" && this.titleScreen()}
        {playing && this.hud()}
        {playing && !s.explore && i >= 0 && s.shown && (
          <aside key={i} ref={this.side} className={`mc-side mc-panel${i === 0 ? " mc-first" : ""}`} aria-label={PLACES[i].title}>
            <p className="mc-where">{PLACES[i].name}</p><button type="button" className="mc-x" aria-label="Hide text" title="Hide (H)" onClick={() => this.setState({ shown: false })}>×</button>
            {i ? <h2>{PLACES[i].title}</h2> : <h1>{PLACES[i].title}</h1>}
            <Content place={i} act={this.act} slug={s.slug} />
            {i === 0 && <><div className="mc-btns"><button type="button" className="mc-btn mc-go" onClick={() => this.act("place:1")}>Start walking</button>{!s.touch && <button type="button" className="mc-btn" onClick={this.explore}>Explore freely</button>}</div><p className="mc-hint">{s.touch ? "Swipe up to walk. Hold a block in the ore pile to break it." : "Scroll to walk. Hold the mouse on the ore pile to break blocks."}</p></>}
          </aside>
        )}
        {this.windows()}
        {this.messages()}
      </div>
    );
  }
  messages() { const s = this.state; return <><div className="mc-notes" role="status">{s.note && <p>{s.note}</p>}</div>{s.toast && <div key={s.toast.id} className="mc-toast" role="status"><PixelIcon art={ICONS[s.toast.icon]} size={36} /><p><b>Advancement: {s.toast.title}</b>{s.toast.text}</p></div>}</>; }
  titleScreen() {
    return (
      <div className="mc-title"><div className="mc-dim" />
        <div className="mc-logo"><h1>{site.name}</h1><p aria-hidden="true">{site.tagline}</p></div>
        <div className="mc-menu">
          <button type="button" className="mc-btn mc-go" onClick={this.begin}>Play</button>
          {!this.state.touch && <button type="button" className="mc-btn" onClick={this.explore}>Explore freely</button>}
          <div><button type="button" className="mc-btn" onClick={() => { click(); this.open("options"); }}>Options</button><button type="button" className="mc-btn" onClick={() => { click(); this.open("credits"); }}>Credits</button></div>
          <button type="button" className="mc-btn" onClick={() => { click(); this.open("versions"); }}>Switch version</button>
        </div>
        <p className="mc-legal">{DISCLAIMER}</p>
      </div>
    );
  }
  hud() {
    const s = this.state, at = s.explore ? s.slot : s.place >= 0 ? s.place : s.slot;
    return (
      <>
        {this.engine && <MiniMap engine={this.engine} small={s.phone} />}
        <div className="mc-top"><MusicKey set={this.music} /><button type="button" className="mc-btn" onClick={() => { click(); this.open("inventory"); }}>Inventory</button><button type="button" className="mc-btn" onClick={() => { click(); this.open("pause"); }}>Menu</button></div>
        {s.explore && <div className="mc-cross" aria-hidden="true" />}
        {(s.label || (s.explore && s.block)) && <p className={`mc-tip${s.explore ? " mc-low" : ""}`} aria-hidden="true">{s.label || s.block}</p>}
        {!s.explore && !s.shown && s.place >= 0 && <button type="button" className="mc-btn mc-show" onClick={() => this.setState({ shown: true })}>Show text</button>}
        <nav className="mc-hot" aria-label="Places">
          <div className="mc-xp" title={`${s.saved.seen.length} of 9 places seen`}><span style={{ width: `${(s.saved.seen.length / 9) * 100}%` }} /><b>{s.saved.seen.length}</b><span className="sr-only">{s.saved.seen.length} of 9 places seen</span></div>
          <ol>{PLACES.map((p, k) => <li key={p.name}><button type="button" className={k === at ? "on" : ""} aria-current={k === s.place ? "location" : undefined} title={`${k + 1}. ${p.title}`} onClick={() => { click(); this.go(k); }}><PixelIcon art={ICONS[k]} size={s.phone ? 22 : 30} /><i aria-hidden="true">{k + 1}</i><span className="sr-only">{p.title}</span></button></li>)}</ol>
          <p className={`mc-place${s.phone && s.shown && s.place >= 0 ? " sr-only" : ""}`} role="status">{s.explore ? `${PLACES[s.slot].name}: right click to travel` : s.place >= 0 ? `${PLACES[s.place].title}` : PLACES[s.slot].name}</p>
        </nav>
      </>
    );
  }
  windows() {
    const s = this.state, box = (title: string, body: React.ReactNode, cls = "") => <div className="mc-over" onPointerDown={(e) => { if (e.target === e.currentTarget && s.screen !== "pause") this.close(); }}><div ref={this.dialog} role="dialog" aria-modal="true" aria-label={title} className={`mc-win ${cls}`}><h2>{title}</h2>{body}</div></div>;
    const done = <button type="button" className="mc-btn mc-go mc-done" onClick={this.close}>Done</button>, to = (x: Screen, label: string) => <button type="button" className="mc-btn" onClick={() => { click(); this.open(x); }}>{label}</button>;
    switch (s.screen) {
      case "relock": return <div className="mc-over mc-relock"><div ref={this.dialog} role="dialog" aria-label="Explore"><button type="button" className="mc-btn mc-go" data-first onClick={this.resume}>Click to continue</button><ul className="mc-keys">{HELP_X.map(([k, t]) => <li key={k}><b>{k}</b>{t}</li>)}</ul></div></div>;
      case "panel": return box(PLACES[s.slug ? 1 : Math.max(0, s.place)].title, <><Content place={s.slug ? 1 : Math.max(0, s.place)} act={this.act} slug={s.slug} />{done}</>, "mc-read");
      case "pause": return box("Menu", <div className="mc-menu">
        <button type="button" className="mc-btn mc-go" data-first onClick={this.close}>Back to {s.stills ? "the pictures" : "the world"}</button>
        {!s.stills && !s.touch && (s.explore ? <button type="button" className="mc-btn" onClick={this.endExplore}>Stop exploring</button> : <button type="button" className="mc-btn" onClick={this.explore}>Explore freely</button>)}
        <div>{to("advancements", "Advancements")}{to("music", "Music")}</div><div>{to("options", "Options")}{s.stills ? to("credits", "Credits") : to("help", "Controls")}</div>{!s.stills && to("credits", "Credits")}{to("versions", "Switch version")}<p className="mc-legal">{DISCLAIMER}</p></div>, "mc-clear");
      case "versions": return box("Switch version", <div className="mc-menu">{VERSIONS.map((v) => <button key={v.id} type="button" className="mc-btn mc-ver" disabled={v.id === "block"} onClick={() => { click(); setMode(v.id); }}><VersionIcon id={v.id} size={32} /><span>{v.name}{v.id === "block" ? " (you're here)" : ""}</span></button>)}{done}</div>, "mc-clear");
      case "help": return box("Controls", <><h3>Walking</h3><ul className="mc-keys">{HELP.map(([k, t]) => <li key={k}><b>{k}</b>{t}</li>)}</ul>{!s.touch && <><h3>Exploring</h3><ul className="mc-keys">{HELP_X.map(([k, t]) => <li key={k}><b>{k}</b>{t}</li>)}</ul></>}{done}</>);
      case "options": { const v = s.saved, pick = <T extends string>(label: string, list: [T, string][], now: T, set: (x: T) => void) => <fieldset><legend>{label}</legend>{list.map(([id, t]) => <button key={id} type="button" className="mc-btn" aria-pressed={id === now} onClick={() => { click(); set(id); }}>{t}</button>)}</fieldset>;
        return box("Options", <div className="mc-opts">
          {!s.stills && <>{pick("Graphics", [["auto", "Automatic"], ["fancy", "Fancy"], ["fast", "Fast"]], v.gfx, (gfx) => { this.save({ gfx }); this.quality(gfx); })}
          {pick("Time", [["journey", "Follows the walk"], ["day", "Day"], ["night", "Night"]], v.time, (time) => { this.save({ time }); this.engine?.setTime(time); })}
          {pick("Hand torch (F)", [["on", "On"], ["off", "Off"]], v.hand ? "on" : "off", (x) => { this.save({ hand: x === "on" }); this.engine?.setHand(x === "on"); })}</>}
          {pick("Sounds", [["on", "On"], ["off", "Off"]], v.sound ? "on" : "off", (x) => { this.save({ sound: x === "on" }); setSound(x === "on"); })}
          {pick("Music", [["on", "On"], ["off", "Off"]], v.music ? "on" : "off", (x) => this.music(x === "on"))}
          <Volume />
          {!s.touch && !s.stills && <label className="mc-slide">Field of view when exploring: {v.fov}°<input type="range" min={50} max={100} value={v.fov} onChange={(e) => { this.save({ fov: +e.target.value }); this.engine?.setFov(+e.target.value); }} /></label>}
          <button type="button" className="mc-btn" onClick={() => { click(); this.engine?.resetMine(); this.save({ mined: {}, adv: [], seen: s.place >= 0 ? [s.place] : [] }); this.toasts = []; this.say("Progress and the ore pile are reset"); }}>Reset progress</button>{done}</div>); }
      case "credits": return box("Credits", <div className="mc-read-text"><h3>World</h3><p>Built in code for this site: blocks, textures, creatures, icons and sounds are original. Footsteps and creature calls are made in code, not recorded.</p><h3>Music</h3><p>Kevin MacLeod (incompetech.com), licensed under Creative Commons: By Attribution 4.0. HoliznaCC0 and Komiku, public domain (CC0), from the Free Music Archive.</p><h3>Tools</h3><p>three.js, React and Next.js. Font: Jersey 15. Brand marks: simple-icons.</p><h3>Legal</h3><p>{DISCLAIMER}</p>{done}</div>);
      case "contact": return box("Contact", <><Content place={7} act={this.act} slug="" />{done}</>, "mc-read");
      case "music": return box("Jukebox", <><MusicPlayer set={this.music} />{done}</>);
      case "advancements": return box("Advancements", <><p className="mc-note">{s.saved.adv.length} of {ADVANCEMENTS.length} done</p><ul className="mc-adv">{ADVANCEMENTS.map((a) => { const ok = s.saved.adv.includes(a.id); return <li key={a.id} className={ok ? "ok" : ""}><PixelIcon art={ICONS[a.icon]} size={32} /><span><b>{a.title}{ok ? " (done)" : ""}</b>{a.text}</span></li>; })}</ul>{done}</>);
      case "cv": return box("Resume", <CvViewer onDownload={() => this.act("dl")} onDone={this.close} />, "mc-cv");
      // eslint-disable-next-line @next/next/no-img-element
      case "cert": { const c = certs[s.cert]; return box(c.title, <><img src={c.src} alt={`${c.title}: ${c.caption}`} width={1600} height={1131} /><p>{c.caption}</p>{done}</>, "mc-cert"); }
      case "inventory": return <Inventory saved={s.saved.mined} act={(id) => { if (id.startsWith("place:") || id.startsWith("project:")) this.setState({ back: "play" }); this.act(id); }} close={this.close} box={this.dialog} />;
      default: return null;
    }
  }
}

function MusicKey({ set }: { set: (on: boolean) => void }) { const on = useMusic().playing; return <button type="button" className="mc-btn mc-tune" aria-label="Music" aria-pressed={on} title={on ? "Music is on (M)" : "Music is off (M)"} onClick={() => set(!on)}><svg viewBox="0 0 10 10" width="22" height="22" shapeRendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M3 1h6v6H8v1H6V6h2V3H4v5H3v1H1V7h2z" /></svg></button>; }
function Volume() { const m = useMusic(); return <label className="mc-slide">Music volume: {Math.round(m.volume * 100)}%<input type="range" min={0} max={1} step={0.05} value={m.volume} onChange={(e) => setVolume(+e.target.value)} /></label>; }

/** Searchable grid with everything in the site as items. */
class Inventory extends Component<{ saved: Record<string, number>; act: (id: string) => void; close: () => void; box: React.RefObject<HTMLDivElement | null> }, { q: string; tip: string }> {
  state = { q: "", tip: "" };
  render() {
    const { act, close, box, saved } = this.props, q = this.state.q.trim().toLowerCase();
    // eslint-disable-next-line @next/next/no-img-element
    const logo = (src: string) => <img src={src} alt="" width={34} height={34} />;
    const items: { id: string; name: string; words: string; icon: React.ReactNode }[] = [
      ...PLACES.map((p, i) => ({ id: `place:${i}`, name: i ? p.title : "Start", words: p.name, icon: <PixelIcon art={ICONS[i]} size={34} /> })),
      ...projects.map((p) => ({ id: `project:${p.slug}`, name: p.title, words: `project ${p.stack.join(" ")} ${p.summary}`, icon: logo(p.logo) })),
      ...certs.map((c, i) => ({ id: `cert:${i}`, name: `${c.type} certificate, ${c.event}`, words: `award achievement ${c.caption}`, icon: <PixelIcon art={ICONS[5]} size={34} /> })),
      { id: "cv", name: "Read the CV", words: "resume pdf", icon: <PixelIcon art={ICONS[6]} size={34} /> }, { id: "dl", name: "Download the CV", words: "resume pdf save", icon: <PixelIcon art={ICONS[6]} size={34} /> },
      ...contacts.map((c, i) => ({ id: `link:${i}`, name: c.label, words: `contact social ${c.show}`, icon: <Glyph icon={c.icon} size={30} /> })),
      { id: "music", name: "Jukebox", words: "music song record", icon: <PixelIcon art={ICONS[8]} size={34} /> },
    ].filter((x) => !q || `${x.name} ${x.words}`.toLowerCase().includes(q));
    const mined = Object.entries(saved);
    return (
      <div className="mc-over" onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}><div ref={box} role="dialog" aria-modal="true" aria-label="Inventory" className="mc-win mc-inv">
        <div className="mc-inv-top"><h2>Inventory</h2><input data-first type="search" placeholder="Search" aria-label="Search everything" value={this.state.q} onChange={(e) => this.setState({ q: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter" && items[0]) act(items[0].id); }} /></div>
        <ul className="mc-grid">{items.map((x) => <li key={x.id}><button type="button" onClick={() => act(x.id)} onPointerEnter={() => this.setState({ tip: x.name })} onFocus={() => this.setState({ tip: x.name })}>{x.icon}<span className="mc-item">{x.name}</span></button></li>)}</ul>
        {!items.length && <p>Nothing matches. Try &quot;react&quot; or &quot;resume&quot;.</p>}
        <p className="mc-itemname" aria-hidden="true">{items.some((x) => x.name === this.state.tip) ? this.state.tip : items[0]?.name ?? ""}</p>
        <h3>Blocks you broke</h3>{mined.length ? <ul className="mc-mined">{mined.map(([n, c]) => <li key={n}><b>{c}</b> {n}</li>)}</ul> : <p>None yet. There is an ore pile beside the path in the Overworld.</p>}
        <button type="button" className="mc-btn mc-go mc-done" onClick={close}>Done</button>
      </div></div>
    );
  }
}

/** Round-the-player map with the nine places marked. */
class MiniMap extends Component<{ engine: Engine; small: boolean }> {
  ref = createRef<HTMLCanvasElement>(); t = 0; base: HTMLCanvasElement | null = null;
  componentDidMount() {
    const m = this.props.engine.mapPixels(), b = document.createElement("canvas"); b.width = m.w; b.height = m.h;
    b.getContext("2d")!.putImageData(new ImageData(m.px, m.w, m.h), 0, 0); this.base = b; this.draw(); this.t = window.setInterval(this.draw, 100);
  }
  componentWillUnmount() { clearInterval(this.t); }
  draw = () => {
    const c = this.ref.current?.getContext("2d"), b = this.base; if (!c || !b || document.hidden) return;
    const S = 132, k = 2.2, p = this.props.engine.where(), X = (x: number) => S / 2 + (x - p.x) * k, Y = (z: number) => S / 2 + (z - p.z) * k;
    c.imageSmoothingEnabled = false; c.fillStyle = "#26331d"; c.fillRect(0, 0, S, S); c.drawImage(b, X(0), Y(0), b.width * k, b.height * k);
    c.font = "bold 11px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    SPOTS.forEach(([x, z], i) => { const a = Math.max(8, Math.min(S - 8, X(x))), d = Y(z); if (d < -30 || d > S + 30) return; const y = Math.max(8, Math.min(S - 8, d)); c.fillStyle = "#1a1a1a"; c.fillRect(a - 7, y - 7, 14, 14); c.fillStyle = i === Math.round(p.s) ? "#ffd25a" : "#ffffff"; c.fillText(String(i + 1), a, y + 0.5); });
    c.save(); c.translate(S / 2, S / 2); c.rotate(p.a); c.fillStyle = "#fff"; c.strokeStyle = "#1a1a1a"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -8); c.lineTo(6, 6); c.lineTo(0, 3); c.lineTo(-6, 6); c.closePath(); c.stroke(); c.fill(); c.restore();
  };
  render() { return <canvas ref={this.ref} width={132} height={132} className="mc-map" aria-hidden="true" style={this.props.small ? { width: 84, height: 84 } : undefined} />; }
}
