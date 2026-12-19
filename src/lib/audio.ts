"use client";
import { useSyncExternalStore } from "react";

/**
 * Minecraft-mode audio: the background music (public/audio/music.mp3) and the button click (public/audio/click.mp3).
 * Only those two files play; nothing is generated. Browsers only allow sound after a click or key press, so the
 * music starts on the first one.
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
// Decoded once and played from memory, so the click starts the instant you press (an <audio> element lags).
let clickBuf: AudioBuffer | null | undefined; // undefined = not loaded yet, null = file missing or failed
function initClick() {
  if (clickBuf !== undefined) return;
  clickBuf = null;
  const c = ac();
  if (!c) return;
  fetch("/audio/click.mp3")
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .then((data) => (data ? c.decodeAudioData(data) : null))
    .then((buf) => { if (buf) clickBuf = buf; })
    .catch(() => {});
}

export function playClick() {
  load();
  if (!state.sfx) return;
  initClick();
  if (!clickBuf || !ctx || !master) return;
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = clickBuf; g.gain.value = 0.8;
  src.connect(g).connect(master);
  src.start();
}

/* ------------------------------------------------------------ music */
let musicEl: HTMLAudioElement | null = null;

function startMusic() {
  if (!state.music) return;
  musicEl ??= Object.assign(new Audio("/audio/music.mp3"), { loop: true, volume: 0.4 });
  if (musicEl.paused) void musicEl.play().catch(() => {});
}
function stopMusic() { musicEl?.pause(); }

/** Called on the first click or key press in Minecraft mode (browsers need a gesture to start audio). */
export function unlockAudio() {
  load();
  ac();
  initClick();
  startMusic();
}

/** Leaving Minecraft mode. */
export function silence() { stopMusic(); }

export function setMusic(on: boolean) {
  load();
  state = { ...state, music: on };
  emit();
  if (on) startMusic(); else stopMusic();
}
export function setSfx(on: boolean) {
  load();
  state = { ...state, sfx: on };
  emit();
  if (on) playClick();
}
