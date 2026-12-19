"use client";
import { useSyncExternalStore } from "react";

/**
 * Minecraft-mode audio: calm background music and the button click.
 * Both are synthesised with Web Audio, so nothing copyrighted ships with the site. To use real recordings, drop
 * public/audio/music.mp3 and/or public/audio/click.mp3 (any browser-playable format with that name) and they
 * replace the synthesised versions automatically.
 * Browsers only allow sound after a click or key press, so the music starts on the first one.
 */
type State = { music: boolean; sfx: boolean };
const KEY = "vm-audio";
const subs = new Set<() => void>();
let state: State = { music: true, sfx: true };
let loaded = false;

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { const s = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (s) state = { music: s.music !== false, sfx: s.sfx !== false }; } catch {}
}
const emit = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} subs.forEach((s) => s()); };

export function useAudioState(): State {
  return useSyncExternalStore(
    (cb) => { subs.add(cb); return () => subs.delete(cb); },
    () => { load(); return state; },
    () => state,
  );
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
function ac() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/* ------------------------------------------------------------ click */
let clickFile: HTMLAudioElement | null | undefined; // undefined = not checked yet, null = none
function probe(url: string) {
  return fetch(url, { method: "HEAD" }).then((r) => r.ok && (r.headers.get("content-type") ?? "").startsWith("audio")).catch(() => false);
}

function initClick() {
  if (clickFile !== undefined) return;
  clickFile = null;
  probe("/audio/click.mp3").then((ok) => { if (ok) { clickFile = new Audio("/audio/click.mp3"); clickFile.preload = "auto"; } });
}

export function playClick() {
  load();
  if (!state.sfx) return;
  initClick();
  if (clickFile) { const a = clickFile.cloneNode() as HTMLAudioElement; a.volume = 0.6; void a.play().catch(() => {}); return; }
  const c = ac();
  if (!c || !master) return;
  const t = c.currentTime;
  // a short, dry wooden "tock": a quick pitch drop plus a breath of noise
  const o = c.createOscillator(), g = c.createGain();
  o.type = "triangle";
  o.frequency.setValueAtTime(820, t);
  o.frequency.exponentialRampToValueAtTime(260, t + 0.06);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.9, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + 0.1);
  const n = c.createBufferSource(), nb = c.createBuffer(1, Math.floor(c.sampleRate * 0.03), c.sampleRate), d = nb.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  n.buffer = nb;
  const ng = c.createGain(); ng.gain.value = 0.3;
  n.connect(ng).connect(master); n.start(t);
}

/* ------------------------------------------------------------ music */
let musicEl: HTMLAudioElement | null = null;
let musicMode: "unknown" | "file" | "synth" = "unknown";
let timer: ReturnType<typeof setTimeout> | undefined;
let bus: GainNode | null = null;
let started = false;
if (typeof window !== "undefined") (window as unknown as { __mcAudio: () => unknown }).__mcAudio = () => ({ ctx: ctx?.state, started, musicMode, ...state });

const SCALE = [0, 2, 4, 7, 9]; // C major pentatonic: always sounds gentle
function note(c: AudioContext, out: AudioNode, freq: number, t: number, len: number, vel: number) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vel, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  g.connect(out);
  [[1, "sine", 1], [2, "triangle", 0.18], [3, "sine", 0.06]].forEach(([m, type, a]) => {
    const o = c.createOscillator(), og = c.createGain();
    o.type = type as OscillatorType; o.frequency.value = freq * (m as number); og.gain.value = a as number;
    o.connect(og).connect(g); o.start(t); o.stop(t + len + 0.05);
  });
}

function startSynth() {
  const c = ac();
  if (!c || !master) return;
  if (!bus) {
    bus = c.createGain(); bus.gain.value = 1;
    // a soft echo so single notes hang in the air
    const dl = c.createDelay(1), fb = c.createGain(), wet = c.createGain();
    dl.delayTime.value = 0.42; fb.gain.value = 0.42; wet.gain.value = 0.5;
    bus.connect(master); bus.connect(dl); dl.connect(fb).connect(dl); dl.connect(wet).connect(master);
  }
  let last = 2;
  const next = () => {
    if (!state.music || !ctx || !bus) return;
    const t = ctx.currentTime + 0.05;
    const phrase = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < phrase; i++) {
      last = Math.min(SCALE.length * 2 - 1, Math.max(0, last + Math.round((Math.random() - 0.45) * 3)));
      const semis = SCALE[last % SCALE.length] + 12 * Math.floor(last / SCALE.length);
      note(ctx, bus, 261.63 * Math.pow(2, semis / 12), t + i * (0.55 + Math.random() * 0.35), 3.6, 0.5);
    }
    // rests between phrases, like the game's own pauses
    timer = setTimeout(next, 4500 + Math.random() * 6000);
  };
  next();
}

async function startMusic() {
  if (started || !state.music) return;
  started = true;
  if (musicMode === "unknown") musicMode = (await probe("/audio/music.mp3")) ? "file" : "synth";
  if (musicMode === "file") {
    musicEl ??= Object.assign(new Audio("/audio/music.mp3"), { loop: true, volume: 0.4 });
    void musicEl.play().catch(() => { started = false; });
  } else {
    startSynth();
  }
}

function stopMusic() {
  started = false;
  clearTimeout(timer);
  musicEl?.pause();
  if (bus && ctx) { bus.gain.cancelScheduledValues(0); }
  if (ctx && ctx.state === "running" && musicMode === "synth") {
    // let the last notes ring out softly, then nothing new is scheduled
  }
}

/** Called on the first click or key press in Minecraft mode (browsers need a gesture to start audio). */
export function unlockAudio() {
  load();
  initClick();
  ac();
  if (state.music) void startMusic();
}

/** Leaving Minecraft mode. */
export function silence() { stopMusic(); }

export function setMusic(on: boolean) {
  load();
  state = { ...state, music: on };
  emit();
  if (on) { ac(); void startMusic(); } else stopMusic();
}
export function setSfx(on: boolean) {
  load();
  state = { ...state, sfx: on };
  emit();
  if (on) { ac(); playClick(); }
}
