"use client";
import { useSyncExternalStore } from "react";

/** One player shared by the Windows and Minecraft versions. Nothing downloads until someone presses play. */
export type Track = { file: string; title: string; artist: string; source: string; licence: "CC BY 4.0" | "CC0 1.0" };
const inc = (title: string, file: string): Track => ({ title, file, artist: "Kevin MacLeod", source: "https://incompetech.com/", licence: "CC BY 4.0" });
const hol = (title: string, file: string): Track => ({ title, file, artist: "HoliznaCC0", source: "https://freemusicarchive.org/music/holiznacc0/winter-lofi/", licence: "CC0 1.0" });
const kom = (title: string, file: string): Track => ({ title, file, artist: "Komiku", source: "https://freemusicarchive.org/music/Komiku/Its_time_for_adventure_/", licence: "CC0 1.0" });
export const TRACKS: Track[] = [
  hol("Winter Blues", "winter-blues"), kom("Barque sur le lac", "barque"), inc("Immersed", "immersed"), hol("Snow Drift", "snow-drift"),
  kom("Un coin loin du monde", "coin"), inc("Airship Serenity", "airship"), hol("Fire Place", "fire-place"), inc("A Very Brady Special", "brady"),
];
export const LICENCE_URL = { "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/", "CC0 1.0": "https://creativecommons.org/publicdomain/zero/1.0/" };

type State = { i: number; playing: boolean; at: number; dur: number; volume: number; error: boolean };
let state: State = { i: 0, playing: false, at: 0, dur: 0, volume: 0.3, error: false };
const server = state;
const subs = new Set<() => void>();
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((s) => s()); };
export const useMusic = () => useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => state, () => server);

let el: HTMLAudioElement | null = null;
let fade = 0;
let loaded = -1;
function audio() {
  if (el) return el;
  el = new Audio();
  el.preload = "none";
  el.addEventListener("timeupdate", () => { const at = Math.floor(el!.currentTime); if (at !== state.at) set({ at }); });
  el.addEventListener("durationchange", () => { if (Number.isFinite(el!.duration)) set({ dur: el!.duration }); });
  el.addEventListener("ended", () => skip(1));
  el.addEventListener("error", () => { if (loaded >= 0) set({ playing: false, error: true }); });
  return el;
}
function ramp(to: number, ms: number, done?: () => void) {
  const a = audio(), from = a.volume, t0 = performance.now();
  clearInterval(fade);
  fade = window.setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
    if (k === 1) { clearInterval(fade); done?.(); }
  }, 40);
}
export function play(i = state.i) {
  const a = audio();
  if (loaded !== i || state.error) { a.src = `/audio/music/${TRACKS[i].file}.m4a`; loaded = i; }
  a.volume = 0;
  set({ i, playing: true, error: false, at: Math.floor(a.currentTime || 0) });
  a.play().then(() => ramp(state.volume, 1200), (e: Error) => { if (e.name !== "AbortError") set({ playing: false, error: e.name !== "NotAllowedError" }); });
}
export function pause() {
  if (!state.playing) return;
  set({ playing: false });
  ramp(0, 350, () => { if (!state.playing) el?.pause(); });
}
/** Soft music behind the Minecraft world, unless the visitor picked a volume. */
const SOFT = 0.1, USUAL = 0.3;
export function background() { if (state.playing) return; if (!chosen) set({ volume: SOFT }); play(); }
export function leaveBackground() { pause(); if (!chosen) set({ volume: USUAL }); }
export const isPlaying = () => state.playing;
export const toggle = () => (state.playing ? pause() : play());
export function skip(d: number) {
  const i = (state.i + d + TRACKS.length) % TRACKS.length;
  if (state.playing) play(i); else { set({ i, at: 0, dur: 0, error: false }); }
}
let chosen = false; // the visitor moved the volume slider
export function setVolume(volume: number) { chosen = true; set({ volume }); if (el && state.playing) { clearInterval(fade); el.volume = volume; } }
export const clockOf = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
if (typeof window !== "undefined") window.addEventListener("vm-normal", pause); // back on the normal site: silence
