import { CALL_NAMES, RATE, STEP_NAMES, VARIANTS, makeCall, makeStep, surfaceOf, voiceOf } from "./voices";

/** Every sound is made in the browser: no audio files. */
let ctx: AudioContext | null = null;
let on = true;
export const setSound = (v: boolean) => { on = v; };
/** Browsers refuse sound before the first click or key, so nothing is started until then. */
function start() { if (!on || (!ctx && navigator.userActivation && !navigator.userActivation.hasBeenActive)) return null; try { ctx ??= new AudioContext(); if (ctx.state === "suspended") ctx.resume().catch(() => {}); return ctx; } catch { return null; } }
function tone(f: number, at: number, len: number, vol: number, type: OscillatorType = "square") {
  const c = start(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + len);
}
function noise(len: number, freq: number, vol: number) {
  const c = start(); if (!c) return;
  const b = c.createBuffer(1, Math.floor(c.sampleRate * len), c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = b; f.type = "lowpass"; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(c.destination); s.start();
}
export const click = () => { if (start()) prepare(); tone(520, 0, 0.05, 0.03); tone(360, 0.02, 0.05, 0.025); };
/** Finished sounds, made the first time each is needed. */
const kept = new Map<string, AudioBuffer>();
function sample(key: string, make: () => Float32Array, vol: number, pan = 0, speed = 1, dull = 0) {
  const c = start(); if (!c || c.state !== "running" || vol < 0.004) return;
  prepare();
  const b = kept.get(key) ?? keep(c, key, make);
  const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = b; s.playbackRate.value = speed; g.gain.value = vol; p.pan.value = pan;
  if (dull > 0.05) { const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 9000 * (1 - dull) + 700; s.connect(f).connect(g); } else s.connect(g);
  g.connect(p).connect(world(c)); s.start();
}
function keep(c: AudioContext, key: string, make: () => Float32Array) { const d = make(), b = c.createBuffer(1, d.length, RATE); b.getChannelData(0).set(d); kept.set(key, b); return b; }
const later = (f: () => void) => { if ("requestIdleCallback" in window) requestIdleCallback(f, { timeout: 4000 }); else setTimeout(f, 120); };
let ready = false;
/** Makes the sounds one by one while nothing else is happening, footsteps first. */
function prepare() {
  if (ready || !ctx) return; ready = true;
  const jobs: [string, () => Float32Array][] = [];
  for (let v = 0; v < VARIANTS; v++) for (const n of STEP_NAMES) jobs.push([`step ${n} ${v}`, () => makeStep(n, v)]);
  for (let v = 0; v < VARIANTS; v++) for (const n of CALL_NAMES) jobs.push([`call ${n} ${v}`, () => makeCall(n, v)]);
  const next = () => { const j = jobs.shift(); if (!j || !ctx) return; if (!kept.has(j[0])) keep(ctx, ...j); later(next); }; later(next);
}
/** Steps and calls stay in the background: this sets how loud they are together, and the limiter keeps a crowd from adding up. */
const LEVEL = 0.5;
let out: AudioNode | null = null;
function world(c: AudioContext) {
  if (out) return out;
  const g = c.createGain(), l = c.createDynamicsCompressor(); g.gain.value = LEVEL;
  l.threshold.value = -26; l.knee.value = 6; l.ratio.value = 12; l.attack.value = 0.003; l.release.value = 0.15;
  // Browsers make a limiter lift everything by about 12 dB; this takes that back and more (measured: 8 dB below the first version).
  const back = c.createGain(); back.gain.value = 0.2; g.connect(l).connect(back).connect(c.destination); out = g; return g;
}
let foot = 0;
/** One footfall on a block; force 1 is a normal step. */
export function step(block: string, force = 1) { const k = surfaceOf(block), v = foot++ % VARIANTS; sample(`step ${k} ${v}`, () => makeStep(k, v), 0.2 * force, foot % 2 ? 0.08 : -0.08, 0.93 + Math.random() * 0.14); }
const LOUD: Record<string, number> = { bee: 0.2, creeper: 0.3, spider: 0.3, warden: 0.6, enderman: 0.34, zombie: 0.36, golem: 0.3, hen: 0.34 };
/** A creature's call from where it stands: pan -1 left to 1 right, far 0 near to 1 at the edge of hearing. */
export function call(kind: string, pan: number, far: number) { const k = voiceOf(kind); if (!k) return; const v = Math.floor(Math.random() * VARIANTS); sample(`call ${k} ${v}`, () => makeCall(k, v), (LOUD[k] ?? 0.42) * (1 - far) ** 1.6, pan * 0.75, 0.94 + Math.random() * 0.12, far); }
export const dig = (block: string) => step(block, 1.1);
export const pop = (block: string) => { step(block, 2); noise(0.12, 1200, 0.1); };
export const chime = () => { tone(660, 0, 0.18, 0.035, "triangle"); tone(880, 0.1, 0.18, 0.035, "triangle"); tone(1320, 0.2, 0.32, 0.035, "triangle"); };
/** Free the sound engine when leaving the world. */
export const closeSound = () => { ctx?.close().catch(() => {}); ctx = null; kept.clear(); ready = false; out = null; };
